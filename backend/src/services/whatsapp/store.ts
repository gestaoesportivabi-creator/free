/**
 * Persistência só em memória. Não abre Prisma, não escreve em
 * whatsapp_vinculos nem em scout_subscriptions. SQL do plano continua ilustrativo.
 */

import { OPT_IN_VERSAO } from './defaults';

export type PassoSessao =
  | 'aguardando_opt_in'
  | 'experiencia'
  | 'oferta'
  | 'humano';

export type VinculoMemoria = {
  phoneE164: string;
  optedInAt: Date | null;
  experienciaAte: Date | null;
  consentTextVersion: string | null;
  autorizouImagem: boolean;
  clipesProntos: number;
  gpuUsdGasto: number;
  jobEmAndamentoId: string | null;
};

export type SessaoMemoria = {
  phoneE164: string;
  step: PassoSessao;
  updatedAt: Date;
};

export type JobMemoria = {
  id: string;
  phoneE164: string;
  mediaId: string;
  wamid: string;
  status: 'recebido' | 'pronto' | 'falhou';
  duracaoS: number;
  gpuUsdEstimado: number;
  createdAt: Date;
};

export type WhatsAppStore = {
  vinculos: Map<string, VinculoMemoria>;
  sessoes: Map<string, SessaoMemoria>;
  jobs: Map<string, JobMemoria>;
  wamids: Set<string>;
};

function novoStore(): WhatsAppStore {
  return {
    vinculos: new Map(),
    sessoes: new Map(),
    jobs: new Map(),
    wamids: new Set(),
  };
}

let store: WhatsAppStore = novoStore();

export function obterStore(): WhatsAppStore {
  return store;
}

export function resetStore(): WhatsAppStore {
  store = novoStore();
  return store;
}

export function obterOuCriarVinculo(phoneE164: string): VinculoMemoria {
  const atual = store.vinculos.get(phoneE164);
  if (atual) return atual;
  const criado: VinculoMemoria = {
    phoneE164,
    optedInAt: null,
    experienciaAte: null,
    consentTextVersion: null,
    autorizouImagem: false,
    clipesProntos: 0,
    gpuUsdGasto: 0,
    jobEmAndamentoId: null,
  };
  store.vinculos.set(phoneE164, criado);
  return criado;
}

export function gravarSessao(phoneE164: string, step: PassoSessao, agora: Date): SessaoMemoria {
  const sessao: SessaoMemoria = { phoneE164, step, updatedAt: agora };
  store.sessoes.set(phoneE164, sessao);
  return sessao;
}

export function obterSessao(phoneE164: string): SessaoMemoria | undefined {
  return store.sessoes.get(phoneE164);
}

export function registrarOptIn(phoneE164: string, agora: Date, experienciaAte: Date): VinculoMemoria {
  const vinculo = obterOuCriarVinculo(phoneE164);
  if (vinculo.optedInAt) {
    return vinculo;
  }
  vinculo.optedInAt = agora;
  vinculo.experienciaAte = experienciaAte;
  vinculo.consentTextVersion = OPT_IN_VERSAO;
  vinculo.autorizouImagem = true;
  return vinculo;
}

export function marcarWamid(wamid: string): boolean {
  if (!wamid) return true;
  if (store.wamids.has(wamid)) return false;
  store.wamids.add(wamid);
  return true;
}

let sequenciaJob = 0;

export function criarJob(job: Omit<JobMemoria, 'id'>): JobMemoria {
  sequenciaJob += 1;
  const criado: JobMemoria = { ...job, id: `job_${sequenciaJob}` };
  store.jobs.set(criado.id, criado);
  const vinculo = obterOuCriarVinculo(job.phoneE164);
  vinculo.jobEmAndamentoId = criado.id;
  return criado;
}

export function obterJob(id: string): JobMemoria | undefined {
  return store.jobs.get(id);
}

export function concluirJob(
  id: string,
  resultado: 'pronto' | 'falhou',
  gpuUsdGasto = 0
): JobMemoria | undefined {
  const job = store.jobs.get(id);
  if (!job) return undefined;
  job.status = resultado;
  const vinculo = obterOuCriarVinculo(job.phoneE164);
  if (vinculo.jobEmAndamentoId === id) {
    vinculo.jobEmAndamentoId = null;
  }
  if (resultado === 'pronto') {
    vinculo.clipesProntos += 1;
    vinculo.gpuUsdGasto += gpuUsdGasto;
  }
  return job;
}

export function resetSequenciaJob(): void {
  sequenciaJob = 0;
}
