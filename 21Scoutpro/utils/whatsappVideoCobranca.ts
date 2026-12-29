/** Cobrança do Scout 21 Vídeo. Rascunho: o bot não cobra e o checkout fica desligado. */

export const SCOUT_VIDEO_PATH = '/scout-21-video';
export const EXPERIENCIA_DIAS = 7;
export const APP_TRIAL_DIAS = 30;
export const OFERTA_JOGO_BRL = 49;
export const OFERTA_MES_BRL = 149;
export const JOGOS_NO_MES = 4;
export const JOGO_MAX_MIN = 40;
export const BOT_COBRA = false;
export const CHECKOUT_HABILITADO = false;
export const NUMERO_HUMANO = '(48) 99148-6176';
export const NUMERO_HUMANO_WA = '5548991486176';

export const UPGRADE_CTA_HREF =
  `https://wa.me/${NUMERO_HUMANO_WA}?text=` +
  encodeURIComponent(
    'Olá, os 7 dias da análise no WhatsApp acabaram e quero o Scout 21 Vídeo: R$ 49 o jogo ou R$ 149 o mês.'
  );

export const TEXTO_OFERTA =
  'Seus 7 dias de análise grátis no WhatsApp terminaram (ou a cota de 3 clipes acabou). ' +
  'Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, sai a R$ 149. ' +
  'Este chat não cobra. Para seguir, fale com a gente no (48) 99148-6176.';

export type PlanoId = 'experiencia' | 'jogo' | 'mes';

export interface PlanoUpgrade {
  id: PlanoId;
  nome: string;
  precoBrl: number;
  resumo: string;
  anunciado: boolean;
}

export const PLANOS_UPGRADE: PlanoUpgrade[] = [
  {
    id: 'experiencia',
    nome: 'Experiência',
    precoBrl: 0,
    resumo: '7 dias, 3 clipes de até 60 segundos. Sem jogo de 40 min.',
    anunciado: true,
  },
  {
    id: 'jogo',
    nome: 'Jogo',
    precoBrl: OFERTA_JOGO_BRL,
    resumo: '1 jogo de até 40 min. PDF, revisão no app e o que o técnico aceitar.',
    anunciado: true,
  },
  {
    id: 'mes',
    nome: 'Mês do técnico',
    precoBrl: OFERTA_MES_BRL,
    resumo: '4 jogos de até 40 min. O quinto pede jogo avulso.',
    anunciado: true,
  },
];

const MOTIVO_PARA_TECNICO: Record<string, string> = {
  experiencia: 'Ainda nos 7 dias grátis',
  plano_mes: 'Plano do mês',
  plano_jogo: 'Jogo avulso',
  dia_8: 'Os 7 dias grátis acabaram',
  cota_clipes: 'Os 3 clipes grátis acabaram',
  jogo_pago: 'Este clipe passa de 60 segundos',
  sem_opt_in: 'A análise no WhatsApp ainda não foi ligada',
  oferta: 'É preciso escolher um plano',
};

/** Texto da tela. O código interno continua só na regra de liberação. */
export function motivoParaTecnico(motivo: string): string {
  return MOTIVO_PARA_TECNICO[motivo] ?? 'Situação do plano';
}

export function isScoutVideoPath(path: string): boolean {
  const p = path.replace(/\/$/, '') || '/';
  return p === SCOUT_VIDEO_PATH;
}

export function catalogoUpgrade() {
  return {
    rascunho: true,
    botCobra: BOT_COBRA,
    checkout: CHECKOUT_HABILITADO,
    experienciaDias: EXPERIENCIA_DIAS,
    appTrialDias: APP_TRIAL_DIAS,
    planos: PLANOS_UPGRADE.filter((p) => p.anunciado),
    ctaHref: UPGRADE_CTA_HREF,
    numeroHumano: NUMERO_HUMANO,
    textoOferta: TEXTO_OFERTA,
  };
}

export interface GatingUiInput {
  optedInAt: Date | null;
  agora: Date;
  clipesProntos: number;
  duracaoS: number;
  planoPago?: 'jogo' | 'mes' | null;
  jogosMesUsados?: number;
  jogosAvulsosRestantes?: number;
  mesAte?: Date | null;
  appTrialEndsAt?: Date | null;
}

export function avaliarGatingUi(input: GatingUiInput) {
  const appTrialAtivo =
    input.appTrialEndsAt != null && input.agora.getTime() < input.appTrialEndsAt.getTime();

  if (!input.optedInAt) {
    return resultado(false, 'sem_opt_in', false, null, appTrialAtivo);
  }

  const fim = new Date(input.optedInAt.getTime() + EXPERIENCIA_DIAS * 86_400_000);
  const naExperiencia = input.agora.getTime() < fim.getTime();
  const clipesOk = input.clipesProntos < 3;
  const clipeCurto = input.duracaoS > 0 && input.duracaoS <= 60;

  if (naExperiencia && clipesOk && clipeCurto) {
    return resultado(true, 'experiencia', false, 'experiencia', appTrialAtivo);
  }

  if (input.planoPago === 'mes' && input.mesAte && input.agora.getTime() < input.mesAte.getTime()) {
    if ((input.jogosMesUsados ?? 0) < JOGOS_NO_MES && input.duracaoS <= JOGO_MAX_MIN * 60) {
      return resultado(true, 'plano_mes', false, 'mes', appTrialAtivo);
    }
  }

  if (
    (input.planoPago === 'jogo' || (input.jogosAvulsosRestantes ?? 0) > 0) &&
    (input.jogosAvulsosRestantes ?? (input.planoPago === 'jogo' ? 1 : 0)) > 0 &&
    input.duracaoS <= JOGO_MAX_MIN * 60
  ) {
    return resultado(true, 'plano_jogo', false, 'jogo', appTrialAtivo);
  }

  const motivo = !naExperiencia
    ? 'dia_8'
    : !clipesOk
      ? 'cota_clipes'
      : input.duracaoS > 60
        ? 'jogo_pago'
        : 'oferta';

  return resultado(false, motivo, true, null, appTrialAtivo);
}

function resultado(
  permitido: boolean,
  motivo: string,
  oferta: boolean,
  modo: string | null,
  appTrialAtivo: boolean
) {
  return {
    permitido,
    motivo,
    oferta,
    modo,
    cobra: false as const,
    checkout: false as const,
    botCobra: false as const,
    appTrialLiberaWhatsapp: false as const,
    appTrialAtivo,
    experienciaDias: EXPERIENCIA_DIAS,
    appTrialDias: APP_TRIAL_DIAS,
    texto: oferta ? TEXTO_OFERTA : null,
  };
}
