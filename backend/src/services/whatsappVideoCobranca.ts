/**
 * Cobrança do Assistente WhatsApp no dia 8. Rascunho em memória.
 *
 * Não importa Prisma. Não lê DATABASE_URL. Não chama Stripe.
 * Não altera scout_subscriptions nem TRIAL_DURATION_DAYS.
 */

export const CONTRATO_VERSAO = 'scout21.whatsapp.cobranca.v1';
export const EXPERIENCIA_DIAS = 7;
export const APP_TRIAL_DIAS = 30;
export const CLIPES_MAX = 3;
export const CLIPE_MAX_S = 60;
export const GPU_TETO_USD = 2;
export const OFERTA_JOGO_BRL = 49;
export const OFERTA_MES_BRL = 149;
export const JOGO_MAX_S = 40 * 60;
export const JOGOS_NO_MES = 4;
export const BOT_COBRA = false;
export const COBRANCA_ATIVA = false;
export const STRIPE_LIVE = false;
export const CHECKOUT_HABILITADO = false;
export const PIX_HABILITADO = false;
export const GRAVAR_BANCO = false;
export const NUMERO_HUMANO = '(48) 99148-6176';
export const NUMERO_HUMANO_WA = '5548991486176';

export const TEXTO_OFERTA =
  'Seus 7 dias de análise grátis no WhatsApp terminaram (ou a cota de 3 ' +
  'clipes acabou). Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, ' +
  'sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no ' +
  '(48) 99148-6176.';

export const TEXTO_UPGRADE =
  'Scout 21 Vídeo. Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, ' +
  'sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no ' +
  '(48) 99148-6176.';

export type PlanoPublico = 'jogo' | 'mes';

export interface DireitoRascunho {
  plano: PlanoPublico | string;
  marcado_pago: boolean;
  jogos_avulsos_restantes?: number;
  jogos_mes_usados?: number;
  mes_ate?: string | null;
}

export interface AvaliarAcessoInput {
  optedInAt: Date | null;
  agora: Date;
  autorizouImagem: boolean;
  clipesProntos: number;
  gpuUsdGasto: number;
  gpuUsdEstimado: number;
  duracaoS: number;
  jobFalhou?: boolean;
  direito?: DireitoRascunho | null;
  appTrialEndsAt?: Date | null;
}

export interface AcessoResultado {
  permitido: boolean;
  motivo: string;
  oferta: boolean;
  cobra: false;
  bot_cobra: false;
  checkout: false;
  pix: false;
  stripe_live: false;
  gravar_banco: false;
  rascunho: true;
  modo: string | null;
  texto: string | null;
  experiencia_ate: string | null;
  clipes_restantes: number | null;
  app_trial_dias: 30;
  experiencia_dias: 7;
  app_trial_libera_whatsapp: false;
  scout_subscriptions: 'intocado';
  consome_clipe?: boolean;
  consome_jogo?: boolean;
  jogos_mes_restantes?: number;
  jogos_avulsos_restantes?: number;
  app_trial_ends_at?: string;
}

export function catalogoCobranca() {
  return {
    versao: CONTRATO_VERSAO,
    rascunho: true as const,
    cobranca_ativa: COBRANCA_ATIVA,
    bot_cobra: BOT_COBRA,
    stripe_live: STRIPE_LIVE,
    checkout: CHECKOUT_HABILITADO,
    pix: PIX_HABILITADO,
    gravar_banco: GRAVAR_BANCO,
    experiencia_dias: EXPERIENCIA_DIAS,
    app_trial_dias: APP_TRIAL_DIAS,
    jogo_max_s: JOGO_MAX_S,
    jogos_no_mes: JOGOS_NO_MES,
    numero_humano: NUMERO_HUMANO,
    numero_humano_wa: NUMERO_HUMANO_WA,
    texto_oferta: TEXTO_OFERTA,
    texto_upgrade: TEXTO_UPGRADE,
    planos: [
      { id: 'experiencia', preco_brl: 0, jogos: 0, clipes: CLIPES_MAX, anunciado: true },
      { id: 'jogo', preco_brl: OFERTA_JOGO_BRL, jogos: 1, duracao_max_s: JOGO_MAX_S, anunciado: true },
      { id: 'mes', preco_brl: OFERTA_MES_BRL, jogos: JOGOS_NO_MES, duracao_max_s: JOGO_MAX_S, anunciado: true },
    ],
    planos_fora_do_anuncio: ['escolinha', 'clube', 'liga'],
    scout_subscriptions: 'intocado' as const,
    trial_duration_days: 'intocado' as const,
  };
}

export function checkoutBloqueado() {
  return {
    enabled: false as const,
    status: 503 as const,
    motivo: 'cobranca_desligada',
    bot_cobra: false as const,
    stripe_live: false as const,
    checkout: false as const,
    pix: false as const,
    texto: TEXTO_UPGRADE,
    numero_humano: NUMERO_HUMANO,
  };
}

export function experienciaAte(optedInAt: Date): Date {
  return new Date(optedInAt.getTime() + EXPERIENCIA_DIAS * 86_400_000);
}

export function avaliarAcesso(input: AvaliarAcessoInput): AcessoResultado {
  if (BOT_COBRA || COBRANCA_ATIVA || STRIPE_LIVE) {
    throw new Error('o bot não cobra');
  }

  const experiencia = avaliarExperiencia(input);
  if (experiencia.permitido) {
    return fechar(experiencia, 'experiencia', input.appTrialEndsAt);
  }
  if (!input.optedInAt || !input.autorizouImagem) {
    return fechar(experiencia, null, input.appTrialEndsAt);
  }

  const pago = avaliarPago(input);
  if (pago) {
    pago.experiencia_ate = experiencia.experiencia_ate;
    return fechar(pago, pago.modo, input.appTrialEndsAt);
  }

  const motivoExp = experiencia.motivo;
  if (
    motivoExp === 'dia_8' ||
    motivoExp === 'cota_clipes' ||
    motivoExp === 'teto_gpu' ||
    motivoExp === 'jogo_fora_da_experiencia'
  ) {
    return fechar(
      {
        permitido: false,
        motivo: motivoExp === 'jogo_fora_da_experiencia' ? 'jogo_pago' : motivoExp,
        oferta: true,
        texto: TEXTO_OFERTA,
        experiencia_ate: experiencia.experiencia_ate,
        clipes_restantes: experiencia.clipes_restantes,
      },
      null,
      input.appTrialEndsAt
    );
  }

  return fechar(experiencia, null, input.appTrialEndsAt);
}

function avaliarExperiencia(input: AvaliarAcessoInput): {
  permitido: boolean;
  motivo: string;
  oferta: boolean;
  texto: string | null;
  experiencia_ate: string | null;
  clipes_restantes: number | null;
  consome_clipe?: boolean;
  modo: string | null;
} {
  if (!input.optedInAt) {
    return recusa('sem_opt_in', 'Sem o sim do opt-in não há análise.');
  }
  if (!input.autorizouImagem) {
    return recusa(
      'sem_autorizacao_imagem',
      'Sem autorização de imagem, inclusive de menor, o job não nasce.'
    );
  }
  if (input.clipesProntos < 0 || input.gpuUsdGasto < 0 || input.gpuUsdEstimado < 0) {
    throw new Error('cota não aceita valor negativo');
  }
  if (input.duracaoS <= 0) {
    return recusa('duracao_invalida', 'Duração tem que ser positiva.');
  }
  if (input.duracaoS < 5) {
    return recusa('clipe_curto', 'Arquivo com menos de 5 segundos para na hora.');
  }

  const fim = experienciaAte(input.optedInAt);
  const estourouPrazo = input.agora.getTime() >= fim.getTime();
  const estourouClipes = input.clipesProntos >= CLIPES_MAX;
  if (estourouPrazo || estourouClipes) {
    return {
      permitido: false,
      motivo: estourouPrazo ? 'dia_8' : 'cota_clipes',
      oferta: true,
      texto: TEXTO_OFERTA,
      experiencia_ate: fim.toISOString(),
      clipes_restantes: Math.max(0, CLIPES_MAX - input.clipesProntos),
      modo: null,
    };
  }
  if (input.duracaoS > CLIPE_MAX_S) {
    return {
      permitido: false,
      motivo: 'jogo_fora_da_experiencia',
      oferta: false,
      texto: 'Na experiência o teto é 60 segundos. Jogo de 40 min fica de fora.',
      experiencia_ate: fim.toISOString(),
      clipes_restantes: CLIPES_MAX - input.clipesProntos,
      modo: null,
    };
  }
  if (input.gpuUsdGasto + input.gpuUsdEstimado > GPU_TETO_USD + 1e-9) {
    return {
      permitido: false,
      motivo: 'teto_gpu',
      oferta: true,
      texto: TEXTO_OFERTA,
      experiencia_ate: fim.toISOString(),
      clipes_restantes: CLIPES_MAX - input.clipesProntos,
      modo: null,
    };
  }

  const consome = !input.jobFalhou;
  return {
    permitido: true,
    motivo: 'experiencia',
    oferta: false,
    texto: null,
    experiencia_ate: fim.toISOString(),
    clipes_restantes: CLIPES_MAX - input.clipesProntos - (consome ? 1 : 0),
    consome_clipe: consome,
    modo: 'experiencia',
  };
}

function avaliarPago(input: AvaliarAcessoInput): {
  permitido: boolean;
  motivo: string;
  oferta: boolean;
  texto: string | null;
  experiencia_ate: string | null;
  clipes_restantes: number | null;
  modo: string | null;
  consome_jogo?: boolean;
  jogos_mes_restantes?: number;
  jogos_avulsos_restantes?: number;
} | null {
  const direito = input.direito;
  if (!direito?.marcado_pago) return null;
  if (input.duracaoS <= 0) {
    return {
      permitido: false,
      motivo: 'duracao_invalida',
      oferta: false,
      texto: 'Duração tem que ser positiva.',
      experiencia_ate: null,
      clipes_restantes: null,
      modo: null,
    };
  }
  if (input.duracaoS > JOGO_MAX_S) {
    return {
      permitido: false,
      motivo: 'jogo_acima_de_40_min',
      oferta: false,
      texto: 'O plano cobre jogo de até 40 minutos.',
      experiencia_ate: null,
      clipes_restantes: null,
      modo: null,
    };
  }

  const avulsos = Number(direito.jogos_avulsos_restantes || 0);
  const usados = Number(direito.jogos_mes_usados || 0);
  const jobFalhou = Boolean(input.jobFalhou);

  if (direito.plano === 'mes') {
    const mesAte = direito.mes_ate ? new Date(direito.mes_ate) : null;
    const mesVigente = Boolean(mesAte && input.agora.getTime() < mesAte.getTime());
    if (mesVigente && usados < JOGOS_NO_MES) {
      return {
        permitido: true,
        motivo: 'plano_mes',
        oferta: false,
        texto: null,
        experiencia_ate: null,
        clipes_restantes: null,
        modo: 'mes',
        consome_jogo: !jobFalhou,
        jogos_mes_restantes: JOGOS_NO_MES - usados - (jobFalhou ? 0 : 1),
      };
    }
    if (avulsos > 0) {
      return {
        permitido: true,
        motivo: 'jogo_avulso',
        oferta: false,
        texto: null,
        experiencia_ate: null,
        clipes_restantes: null,
        modo: 'jogo',
        consome_jogo: !jobFalhou,
        jogos_avulsos_restantes: avulsos - (jobFalhou ? 0 : 1),
      };
    }
    return {
      permitido: false,
      motivo: mesVigente ? 'mes_esgotado' : 'mes_vencido',
      oferta: true,
      texto: TEXTO_OFERTA,
      experiencia_ate: null,
      clipes_restantes: null,
      modo: null,
    };
  }

  if (direito.plano === 'jogo' || avulsos > 0) {
    if (avulsos <= 0) {
      return {
        permitido: false,
        motivo: 'jogo_ja_usado',
        oferta: true,
        texto: TEXTO_OFERTA,
        experiencia_ate: null,
        clipes_restantes: null,
        modo: null,
      };
    }
    return {
      permitido: true,
      motivo: 'plano_jogo',
      oferta: false,
      texto: null,
      experiencia_ate: null,
      clipes_restantes: null,
      modo: 'jogo',
      consome_jogo: !jobFalhou,
      jogos_avulsos_restantes: avulsos - (jobFalhou ? 0 : 1),
    };
  }

  return null;
}

function recusa(motivo: string, texto: string) {
  return {
    permitido: false,
    motivo,
    oferta: false,
    texto,
    experiencia_ate: null,
    clipes_restantes: null,
    modo: null,
  };
}

function fechar(
  base: {
    permitido: boolean;
    motivo: string;
    oferta: boolean;
    texto: string | null;
    experiencia_ate: string | null;
    clipes_restantes: number | null;
    modo?: string | null;
    consome_clipe?: boolean;
    consome_jogo?: boolean;
    jogos_mes_restantes?: number;
    jogos_avulsos_restantes?: number;
  },
  modo: string | null,
  appTrialEndsAt?: Date | null
): AcessoResultado {
  const saida: AcessoResultado = {
    permitido: base.permitido,
    motivo: base.motivo,
    oferta: base.oferta,
    cobra: false,
    bot_cobra: false,
    checkout: false,
    pix: false,
    stripe_live: false,
    gravar_banco: false,
    rascunho: true,
    modo,
    texto: base.texto,
    experiencia_ate: base.experiencia_ate,
    clipes_restantes: base.clipes_restantes,
    app_trial_dias: 30,
    experiencia_dias: 7,
    app_trial_libera_whatsapp: false,
    scout_subscriptions: 'intocado',
  };
  if (base.consome_clipe !== undefined) saida.consome_clipe = base.consome_clipe;
  if (base.consome_jogo !== undefined) saida.consome_jogo = base.consome_jogo;
  if (base.jogos_mes_restantes !== undefined) saida.jogos_mes_restantes = base.jogos_mes_restantes;
  if (base.jogos_avulsos_restantes !== undefined) {
    saida.jogos_avulsos_restantes = base.jogos_avulsos_restantes;
  }
  if (appTrialEndsAt) saida.app_trial_ends_at = appTrialEndsAt.toISOString();
  return saida;
}
