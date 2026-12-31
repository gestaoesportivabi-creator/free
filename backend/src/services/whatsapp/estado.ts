/**
 * Máquina de estados do opt-in e da cota.
 * Relógio de 7 dias começa no SIM. Conta do app continua 30 dias.
 * Sem Prisma, sem cobrança, sem envio real.
 */

import { avaliarCota } from './cota';
import {
  BOT_COBRA,
  GPU_USD_ESTIMADO_CLIPE,
  TEXTO_AINDA_NO_ANTERIOR,
  TEXTO_CLIPE_CURTO,
  TEXTO_CLIPE_LONGO,
  TEXTO_FALHA,
  TEXTO_FILMAR,
  TEXTO_HUMANO,
  TEXTO_OFERTA,
  TEXTO_OPT_IN_PEDIDO_SIM,
  TEXTO_RECEBIDO,
  TEXTO_RECUSA_OPT_IN,
  TEXTO_SEM_SIM,
  TEXTO_YOUTUBE_INSTAGRAM,
  ehNumeroHumano,
  experienciaAte,
  normalizarTelefone,
} from './defaults';
import { MockWhatsAppCloudApi, obterClienteWhatsApp } from './mockCloudApi';
import type { MensagemEntrada } from './payload';
import {
  concluirJob,
  criarJob,
  gravarSessao,
  marcarWamid,
  obterJob,
  obterOuCriarVinculo,
  obterSessao,
  obterStore,
  registrarOptIn,
  type JobMemoria,
  type PassoSessao,
} from './store';

export type Relogio = () => Date;

let relogioAtual: Relogio = () => new Date();

export function definirRelogio(relogio: Relogio): void {
  relogioAtual = relogio;
}

export function resetRelogio(): void {
  relogioAtual = () => new Date();
}

export function agora(): Date {
  return relogioAtual();
}

function normalizarFala(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function ehSim(texto: string): boolean {
  const fala = normalizarFala(texto);
  return fala === 'sim' || fala === 's' || fala === 'yes';
}

function ehNao(texto: string): boolean {
  const fala = normalizarFala(texto);
  return fala === 'nao' || fala === 'n' || fala === 'no';
}

function pedeHumano(texto: string): boolean {
  const fala = normalizarFala(texto);
  return (
    fala === 'humano' ||
    fala === 'atendente' ||
    fala === 'pagar' ||
    fala === 'reclamacao' ||
    fala.includes('falar com uma pessoa')
  );
}

function ehLinkProibido(texto: string): boolean {
  const fala = normalizarFala(texto);
  return (
    fala.includes('youtube.com') ||
    fala.includes('youtu.be') ||
    fala.includes('instagram.com')
  );
}

async function responder(
  cliente: MockWhatsAppCloudApi,
  para: string,
  texto: string
): Promise<void> {
  if (BOT_COBRA) {
    throw new Error('o bot não cobra');
  }
  await cliente.enviarTexto(para, texto);
}

function passoAtual(phone: string): PassoSessao {
  return obterSessao(phone)?.step || 'aguardando_opt_in';
}

export type ResultadoMensagem = {
  phoneE164: string;
  passo: PassoSessao;
  respostas: string[];
  job: JobMemoria | null;
  ignorada: boolean;
  motivo?: string;
};

export async function processarMensagem(
  mensagem: MensagemEntrada,
  opcoes: { cliente?: MockWhatsAppCloudApi; agora?: Date } = {}
): Promise<ResultadoMensagem> {
  const cliente = opcoes.cliente || obterClienteWhatsApp();
  const instante = opcoes.agora || agora();
  const phone = normalizarTelefone(mensagem.de);
  const respostas: string[] = [];

  const emitir = async (texto: string) => {
    respostas.push(texto);
    await responder(cliente, phone, texto);
  };

  if (!phone) {
    return {
      phoneE164: '',
      passo: 'aguardando_opt_in',
      respostas,
      job: null,
      ignorada: true,
      motivo: 'telefone_invalido',
    };
  }

  if (!marcarWamid(mensagem.wamid)) {
    return {
      phoneE164: phone,
      passo: passoAtual(phone),
      respostas,
      job: null,
      ignorada: true,
      motivo: 'wamid_duplicado',
    };
  }

  const vinculo = obterOuCriarVinculo(phone);
  let passo = passoAtual(phone);

  if (pedeHumano(mensagem.texto)) {
    gravarSessao(phone, 'humano', instante);
    await emitir(TEXTO_HUMANO);
    return { phoneE164: phone, passo: 'humano', respostas, job: null, ignorada: false };
  }

  if (ehLinkProibido(mensagem.texto)) {
    await emitir(TEXTO_YOUTUBE_INSTAGRAM);
    return { phoneE164: phone, passo, respostas, job: null, ignorada: false };
  }

  if (!vinculo.optedInAt) {
    if (ehSim(mensagem.texto)) {
      const fim = experienciaAte(instante);
      registrarOptIn(phone, instante, fim);
      gravarSessao(phone, 'experiencia', instante);
      await emitir(TEXTO_FILMAR);
      return {
        phoneE164: phone,
        passo: 'experiencia',
        respostas,
        job: null,
        ignorada: false,
      };
    }
    if (ehNao(mensagem.texto)) {
      gravarSessao(phone, 'aguardando_opt_in', instante);
      await emitir(TEXTO_RECUSA_OPT_IN);
      return {
        phoneE164: phone,
        passo: 'aguardando_opt_in',
        respostas,
        job: null,
        ignorada: false,
      };
    }
    if (mensagem.mediaId) {
      gravarSessao(phone, 'aguardando_opt_in', instante);
      await emitir(TEXTO_SEM_SIM);
      return {
        phoneE164: phone,
        passo: 'aguardando_opt_in',
        respostas,
        job: null,
        ignorada: false,
        motivo: 'sem_opt_in',
      };
    }
    gravarSessao(phone, 'aguardando_opt_in', instante);
    await emitir(TEXTO_OPT_IN_PEDIDO_SIM);
    return {
      phoneE164: phone,
      passo: 'aguardando_opt_in',
      respostas,
      job: null,
      ignorada: false,
    };
  }

  if (passo === 'humano' && !mensagem.mediaId) {
    await emitir(TEXTO_HUMANO);
    return { phoneE164: phone, passo: 'humano', respostas, job: null, ignorada: false };
  }

  const estourouPrazo =
    vinculo.experienciaAte != null && instante.getTime() >= vinculo.experienciaAte.getTime();
  if (estourouPrazo || passo === 'oferta') {
    gravarSessao(phone, 'oferta', instante);
    await emitir(TEXTO_OFERTA);
    return {
      phoneE164: phone,
      passo: 'oferta',
      respostas,
      job: null,
      ignorada: false,
      motivo: estourouPrazo ? 'dia_8' : 'oferta',
    };
  }

  if (!mensagem.mediaId) {
    gravarSessao(phone, 'experiencia', instante);
    await emitir(TEXTO_FILMAR);
    return {
      phoneE164: phone,
      passo: 'experiencia',
      respostas,
      job: null,
      ignorada: false,
    };
  }

  if (vinculo.jobEmAndamentoId) {
    await emitir(TEXTO_AINDA_NO_ANTERIOR);
    return {
      phoneE164: phone,
      passo: 'experiencia',
      respostas,
      job: obterJob(vinculo.jobEmAndamentoId) || null,
      ignorada: false,
      motivo: 'job_em_andamento',
    };
  }

  const midia = cliente.obterMidia(mensagem.mediaId);
  // Sem ffprobe neste PR: duração desconhecida entra como clipe curto típico.
  // Quando o mock informa a duração, o teto de 60 s vale na hora.
  const duracaoS = midia?.duracaoS ?? 30;
  const gpuEstimado = midia?.gpuUsdEstimado ?? GPU_USD_ESTIMADO_CLIPE;
  const cota = avaliarCota({
    optedInAt: vinculo.optedInAt,
    agora: instante,
    autorizouImagem: vinculo.autorizouImagem,
    clipesProntos: vinculo.clipesProntos,
    gpuUsdGasto: vinculo.gpuUsdGasto,
    gpuUsdEstimado: gpuEstimado,
    duracaoS,
  });

  if (!cota.permitido) {
    if (cota.motivo === 'clipe_curto') {
      await emitir(TEXTO_CLIPE_CURTO);
    } else if (cota.motivo === 'jogo_fora_da_experiencia') {
      await emitir(TEXTO_CLIPE_LONGO);
    } else if (cota.oferta && cota.texto) {
      gravarSessao(phone, 'oferta', instante);
      await emitir(cota.texto);
      return {
        phoneE164: phone,
        passo: 'oferta',
        respostas,
        job: null,
        ignorada: false,
        motivo: cota.motivo,
      };
    } else if (cota.texto) {
      await emitir(cota.texto);
    }
    return {
      phoneE164: phone,
      passo: passoAtual(phone),
      respostas,
      job: null,
      ignorada: false,
      motivo: cota.motivo,
    };
  }

  const job = criarJob({
    phoneE164: phone,
    mediaId: mensagem.mediaId,
    wamid: mensagem.wamid,
    status: 'recebido',
    duracaoS,
    gpuUsdEstimado: gpuEstimado,
    createdAt: instante,
  });
  gravarSessao(phone, 'experiencia', instante);
  await emitir(TEXTO_RECEBIDO);
  return {
    phoneE164: phone,
    passo: 'experiencia',
    respostas,
    job,
    ignorada: false,
  };
}

export async function marcarJobPronto(
  jobId: string,
  gpuUsdGasto: number
): Promise<JobMemoria | undefined> {
  const job = concluirJob(jobId, 'pronto', gpuUsdGasto);
  if (!job) return undefined;
  const vinculo = obterOuCriarVinculo(job.phoneE164);
  const instante = agora();
  const cota = avaliarCota({
    optedInAt: vinculo.optedInAt,
    agora: instante,
    autorizouImagem: vinculo.autorizouImagem,
    clipesProntos: vinculo.clipesProntos,
    gpuUsdGasto: vinculo.gpuUsdGasto,
    gpuUsdEstimado: GPU_USD_ESTIMADO_CLIPE,
    duracaoS: 30,
  });
  if (!cota.permitido && cota.oferta) {
    gravarSessao(job.phoneE164, 'oferta', instante);
  }
  return job;
}

export async function marcarJobFalhou(
  jobId: string,
  cliente: MockWhatsAppCloudApi = obterClienteWhatsApp()
): Promise<JobMemoria | undefined> {
  const job = concluirJob(jobId, 'falhou', 0);
  if (!job) return undefined;
  await cliente.enviarTexto(job.phoneE164, TEXTO_FALHA);
  return job;
}

export function vinculoDoTelefone(phone: string) {
  return obterStore().vinculos.get(normalizarTelefone(phone));
}

export function canalEhNumeroHumano(displayPhoneNumber: string | null): boolean {
  return Boolean(displayPhoneNumber && ehNumeroHumano(displayPhoneNumber));
}
