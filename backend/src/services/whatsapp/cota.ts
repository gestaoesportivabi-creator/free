/**
 * Cota da experiência de 7 dias, só em memória.
 * Não grava banco, não cobra e não mexe em scout_subscriptions.
 * Job que falha não consome clipe. Teto de GPU é US$ 2 por telefone.
 */

import {
  BOT_COBRA,
  CLIPE_MAX_S,
  CLIPES_MAX,
  GPU_TETO_USD_POR_TELEFONE,
  TEXTO_OFERTA,
  experienciaAte,
} from './defaults';

export class CotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CotaError';
  }
}

export type CotaResultado = {
  permitido: boolean;
  motivo: string;
  oferta: boolean;
  cobra: boolean;
  texto: string | null;
  experiencia_ate: string | null;
  clipes_restantes: number | null;
  consome_clipe?: boolean;
};

export type AvaliarCotaInput = {
  optedInAt: Date | null;
  agora: Date;
  autorizouImagem: boolean;
  clipesProntos: number;
  gpuUsdGasto: number;
  gpuUsdEstimado: number;
  duracaoS: number;
  jobFalhou?: boolean;
};

function recusa(motivo: string, texto: string): CotaResultado {
  return {
    permitido: false,
    motivo,
    oferta: false,
    cobra: false,
    texto,
    experiencia_ate: null,
    clipes_restantes: null,
  };
}

export function avaliarCota(input: AvaliarCotaInput): CotaResultado {
  if (BOT_COBRA) {
    throw new CotaError('o bot não cobra');
  }
  if (input.optedInAt == null) {
    return recusa('sem_opt_in', 'Sem o sim do opt-in não há análise.');
  }
  if (!input.autorizouImagem) {
    return recusa(
      'sem_autorizacao_imagem',
      'Sem autorização de imagem, inclusive de menor, o job não nasce.'
    );
  }
  if (input.clipesProntos < 0 || input.gpuUsdGasto < 0 || input.gpuUsdEstimado < 0) {
    throw new CotaError('cota não aceita valor negativo');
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
      cobra: false,
      texto: TEXTO_OFERTA,
      experiencia_ate: fim.toISOString(),
      clipes_restantes: Math.max(0, CLIPES_MAX - input.clipesProntos),
    };
  }

  if (input.duracaoS > CLIPE_MAX_S) {
    return recusa(
      'jogo_fora_da_experiencia',
      'Na experiência o teto é 60 segundos. Jogo de 40 min fica de fora.'
    );
  }

  if (input.gpuUsdGasto + input.gpuUsdEstimado > GPU_TETO_USD_POR_TELEFONE + 1e-9) {
    return {
      permitido: false,
      motivo: 'teto_gpu',
      oferta: true,
      cobra: false,
      texto: TEXTO_OFERTA,
      experiencia_ate: fim.toISOString(),
      clipes_restantes: CLIPES_MAX - input.clipesProntos,
    };
  }

  const jobFalhou = Boolean(input.jobFalhou);
  const consome = jobFalhou ? 0 : 1;
  return {
    permitido: true,
    motivo: 'experiencia',
    oferta: false,
    cobra: false,
    texto: null,
    experiencia_ate: fim.toISOString(),
    clipes_restantes: CLIPES_MAX - input.clipesProntos - consome,
    consome_clipe: !jobFalhou,
  };
}
