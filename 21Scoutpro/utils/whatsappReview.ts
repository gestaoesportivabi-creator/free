/**
 * Portão de revisão humana do scout vindo do WhatsApp.
 * Espelha assistente-whatsapp/revisao.py: nada entra no scout sem confirmação,
 * coleta existente não é sobrescrita, clockSnapshot não se mexe, passe fica fora,
 * gravar_banco permanece falso neste MVP.
 */

export const POSSESSION_SOURCE = 'video' as const;
export const REVISAO_WHATSAPP_PATH = '/dashboard/revisao-whatsapp';

export const CAMPOS_PROIBIDOS_SQL = [
  'possession_seconds_with',
  'possession_seconds_without',
] as const;

export type LanceTipo = 'troca' | 'desarme' | 'disputa' | 'gol';
export type LanceStatus = 'pendente' | 'aceito' | 'rejeitado';
export type RevisaoStatus = 'pendente' | 'aceito' | 'rejeitado';

export interface ClockSnapshot {
  currentTimeSeconds: number;
  period: string;
  state: string;
  isRunning: boolean;
  firstHalfLocked: boolean;
}

export interface JogoScoutAtual {
  id: string;
  lineup?: Record<string, unknown> | null;
  possessionSecondsWith?: number | null;
  possessionSecondsWithout?: number | null;
  post_match_event_log?: unknown[] | null;
  collection_phase?: string | null;
}

export interface LanceWhatsApp {
  id: string;
  tempo: string;
  tipo: LanceTipo;
  track_id: number | null;
  numero_camisa: number | null;
  atleta: string | null;
  confianca: number | null;
  status: LanceStatus;
}

export interface TrackWhatsApp {
  track_id: number;
  time: string;
  cor_camisa: string | null;
  numero_camisa: number | null;
  rotulo: string | null;
  confianca: number | null;
  posse_s: number | null;
  n_posses: number | null;
  trocas: number | null;
  desarmes: number | null;
  disputas: number | null;
}

export interface TimeWhatsApp {
  time: string;
  n_tracks: number | null;
  posse_s: number | null;
  posse_pct: number | null;
  trocas: number | null;
  desarmes: number | null;
  disputas: number | null;
}

export interface JogoRevisaoWhatsApp {
  id: string;
  titulo: string;
  origem: 'whatsapp';
  sintetico: true;
  video_id: string;
  equipe_nossa: string | null;
  cores: string[];
  possessionSecondsWith: number | null;
  possessionSecondsWithout: number | null;
  placarNosso: number | null;
  placarAdversario: number | null;
  tracks: TrackWhatsApp[];
  times: TimeWhatsApp[];
  lances: LanceWhatsApp[];
  jogoAtual: JogoScoutAtual;
}

export interface RevisaoHumana {
  status: RevisaoStatus;
  cor_confirmada: boolean;
  cor_escolhida: string | null;
  placar_confirmado: boolean;
}

export interface AnotacaoPublicacao {
  app: {
    lineup: {
      possessionSecondsWith: number | null;
      possessionSecondsWithout: number | null;
    };
    estatisticas: null;
  };
}

export interface PropostaPublicacao {
  permitido: boolean;
  motivos: string[];
  gravar_banco: false;
  escreve_jogos: false;
  clockSnapshot_intocado: true;
  recria_coluna_posse: false;
  passes_publicados: false;
  estatisticas: null;
  lineup_proposto: Record<string, unknown> | null;
  clockSnapshot_preservado: unknown;
}

function numeroNaoNegativo(valor: unknown): number | null {
  if (typeof valor === 'boolean' || valor == null) return null;
  if (typeof valor === 'number' && Number.isFinite(valor) && valor >= 0) return valor;
  return null;
}

export function jogoTemColeta(jogo: JogoScoutAtual | null | undefined): boolean {
  if (!jogo) return false;
  const lineup = jogo.lineup && typeof jogo.lineup === 'object' ? jogo.lineup : {};
  if (numeroNaoNegativo(lineup.possessionSecondsWith) != null) return true;
  if (numeroNaoNegativo(lineup.possessionSecondsWithout) != null) return true;
  if (numeroNaoNegativo(jogo.possessionSecondsWith) != null) return true;
  if (numeroNaoNegativo(jogo.possessionSecondsWithout) != null) return true;
  if (Array.isArray(jogo.post_match_event_log) && jogo.post_match_event_log.length > 0) {
    return true;
  }
  const fase = String(jogo.collection_phase || '')
    .trim()
    .toLowerCase();
  return fase === 'coleta_feita' || fase === 'completa' || fase === 'finalizada' || fase === 'pos_jogo';
}

export function golsPendentes(lances: LanceWhatsApp[]): LanceWhatsApp[] {
  return lances.filter((lance) => lance.tipo === 'gol' && lance.status === 'pendente');
}

export function proporPublicacao(
  anotacao: AnotacaoPublicacao | null | undefined,
  jogo: JogoScoutAtual | null | undefined,
  revisao: Partial<RevisaoHumana> | null | undefined,
  lances: LanceWhatsApp[] = [],
): PropostaPublicacao {
  const revisaoAtual = revisao || {};
  const motivos: string[] = [];

  if (revisaoAtual.status !== 'aceito') motivos.push('revisao_humana_pendente');
  if (!revisaoAtual.cor_confirmada) motivos.push('cor_do_time_nao_confirmada');
  if (jogoTemColeta(jogo)) motivos.push('coleta_existente_nao_sobrescreve');
  if (golsPendentes(lances).length > 0) motivos.push('gol_pendente');
  if (revisaoAtual.status === 'aceito' && !revisaoAtual.placar_confirmado) {
    motivos.push('placar_nao_confirmado');
  }

  const lineupAtual: Record<string, unknown> =
    jogo?.lineup && typeof jogo.lineup === 'object' ? { ...jogo.lineup } : {};
  const proposto: Record<string, unknown> = { ...lineupAtual };

  const posse = anotacao?.app?.lineup || {
    possessionSecondsWith: null,
    possessionSecondsWithout: null,
  };
  const withBall = posse.possessionSecondsWith;
  const withoutBall = posse.possessionSecondsWithout;
  if (withBall == null || withoutBall == null) {
    motivos.push('posse_incompleta');
  } else if (!motivos.includes('coleta_existente_nao_sobrescreve')) {
    proposto.possessionSecondsWith = Math.trunc(withBall);
    proposto.possessionSecondsWithout = Math.trunc(withoutBall);
    proposto.possessionSource = POSSESSION_SOURCE;
  }

  if ('clockSnapshot' in lineupAtual) {
    proposto.clockSnapshot = lineupAtual.clockSnapshot;
  } else {
    delete proposto.clockSnapshot;
  }

  for (const campo of CAMPOS_PROIBIDOS_SQL) {
    delete proposto[campo];
  }

  const permitido = motivos.length === 0;
  return {
    permitido,
    motivos,
    gravar_banco: false,
    escreve_jogos: false,
    clockSnapshot_intocado: true,
    recria_coluna_posse: false,
    passes_publicados: false,
    estatisticas: null,
    lineup_proposto: permitido ? proposto : null,
    clockSnapshot_preservado:
      'clockSnapshot' in lineupAtual ? lineupAtual.clockSnapshot : null,
  };
}

export function motivoLabel(motivo: string): string {
  switch (motivo) {
    case 'revisao_humana_pendente':
      return 'Confirme a revisão antes de qualquer número ir ao scout.';
    case 'cor_do_time_nao_confirmada':
      return 'Diga qual cor é a do seu time.';
    case 'coleta_existente_nao_sobrescreve':
      return 'Este jogo já tem coleta. A análise fica ao lado e não sobrescreve.';
    case 'posse_incompleta':
      return 'Faltou medir a posse com bola ou sem bola. Sem os dois números, a posse não entra no scout e não vira zero.';
    case 'gol_pendente':
      return 'Gol e placar só mudam com a sua confirmação.';
    case 'placar_nao_confirmado':
      return 'Confirme o placar. Gol automático não entra.';
    default:
      return 'Há um impedimento nesta revisão. Confira os itens pendentes.';
  }
}

export function rotuloStatusLance(status: LanceStatus): string {
  switch (status) {
    case 'aceito':
      return 'Aceito';
    case 'rejeitado':
      return 'Rejeitado';
    default:
      return 'Pendente';
  }
}

export function rotuloRastreio(trackId: number | null | undefined, rotulo?: string | null): string {
  if (rotulo && rotulo.trim()) {
    const limpo = rotulo.trim();
    const match = limpo.match(/^track[-_ ]?(\d+)$/i);
    if (match) return `Jogador no vídeo ${match[1]}`;
    return limpo;
  }
  if (trackId == null) return 'Jogador no vídeo não identificado';
  return `Jogador no vídeo ${trackId}`;
}

export function formatarMedida(valor: number | null | undefined): string {
  if (valor == null) return '';
  return String(valor);
}

const CLOCK_SINTETICO: ClockSnapshot = {
  currentTimeSeconds: 120,
  period: '1T',
  state: 'PRIMEIRO_TEMPO',
  isRunning: false,
  firstHalfLocked: false,
};

/** Fixture sintética do contrato. Não é Joinville x Jaraguá e não é dado de cliente. */
export function jogosRevisaoSinteticos(): JogoRevisaoWhatsApp[] {
  return [
    {
      id: 'sintetico-vazio',
      titulo: 'Jogo de exemplo A — sem coleta',
      origem: 'whatsapp',
      sintetico: true,
      video_id: 'fixture-sintetico',
      equipe_nossa: 'azul',
      cores: ['azul', 'branco'],
      possessionSecondsWith: 10,
      possessionSecondsWithout: 30,
      placarNosso: null,
      placarAdversario: null,
      tracks: [
        {
          track_id: 1,
          time: 'azul',
          cor_camisa: 'azul',
          numero_camisa: 7,
          rotulo: 'track-1',
          confianca: 0.8,
          posse_s: 10,
          n_posses: 2,
          trocas: 1,
          desarmes: 0,
          disputas: 1,
        },
        {
          track_id: 2,
          time: 'branco',
          cor_camisa: 'branco',
          numero_camisa: null,
          rotulo: 'track-2',
          confianca: 0.7,
          posse_s: 30,
          n_posses: 3,
          trocas: 1,
          desarmes: 1,
          disputas: 0,
        },
      ],
      times: [
        {
          time: 'azul',
          n_tracks: 1,
          posse_s: 10,
          posse_pct: 25,
          trocas: 1,
          desarmes: 0,
          disputas: 1,
        },
        {
          time: 'branco',
          n_tracks: 1,
          posse_s: 30,
          posse_pct: 75,
          trocas: 1,
          desarmes: 1,
          disputas: 0,
        },
      ],
      lances: [
        {
          id: 'lance-troca-1',
          tempo: '00:12',
          tipo: 'troca',
          track_id: 1,
          numero_camisa: 7,
          atleta: null,
          confianca: 0.8,
          status: 'pendente',
        },
        {
          id: 'lance-desarme-1',
          tempo: '00:28',
          tipo: 'desarme',
          track_id: 2,
          numero_camisa: null,
          atleta: null,
          confianca: 0.7,
          status: 'pendente',
        },
        {
          id: 'lance-gol-1',
          tempo: '00:41',
          tipo: 'gol',
          track_id: 1,
          numero_camisa: 7,
          atleta: null,
          confianca: 0.6,
          status: 'pendente',
        },
      ],
      jogoAtual: {
        id: 'jogo-sintetico-vazio',
        lineup: { clockSnapshot: CLOCK_SINTETICO, kickoffTime: '20:00' },
        post_match_event_log: [],
        collection_phase: null,
      },
    },
    {
      id: 'sintetico-coleta',
      titulo: 'Jogo de exemplo B — coleta já feita',
      origem: 'whatsapp',
      sintetico: true,
      video_id: 'fixture-sintetico-coleta',
      equipe_nossa: 'azul',
      cores: ['azul', 'branco'],
      possessionSecondsWith: 10,
      possessionSecondsWithout: 30,
      placarNosso: 1,
      placarAdversario: 0,
      tracks: [
        {
          track_id: 1,
          time: 'azul',
          cor_camisa: 'azul',
          numero_camisa: 7,
          rotulo: 'track-1',
          confianca: 0.8,
          posse_s: 10,
          n_posses: 2,
          trocas: 1,
          desarmes: 0,
          disputas: 1,
        },
      ],
      times: [
        {
          time: 'azul',
          n_tracks: 1,
          posse_s: 10,
          posse_pct: 25,
          trocas: 1,
          desarmes: 0,
          disputas: 1,
        },
        {
          time: 'branco',
          n_tracks: 1,
          posse_s: 30,
          posse_pct: 75,
          trocas: 1,
          desarmes: 1,
          disputas: 0,
        },
      ],
      lances: [
        {
          id: 'lance-troca-b',
          tempo: '00:15',
          tipo: 'troca',
          track_id: 1,
          numero_camisa: 7,
          atleta: null,
          confianca: 0.8,
          status: 'pendente',
        },
      ],
      jogoAtual: {
        id: 'jogo-sintetico-coleta',
        lineup: {
          possessionSecondsWith: 70,
          possessionSecondsWithout: 30,
          clockSnapshot: CLOCK_SINTETICO,
        },
        post_match_event_log: [{ action: 'goal' }],
        collection_phase: 'coleta_feita',
      },
    },
    {
      id: 'sintetico-sem-lances',
      titulo: 'Jogo de exemplo C — sem lances',
      origem: 'whatsapp',
      sintetico: true,
      video_id: 'fixture-sintetico-vazio',
      equipe_nossa: 'azul',
      cores: ['azul', 'branco'],
      possessionSecondsWith: null,
      possessionSecondsWithout: null,
      placarNosso: null,
      placarAdversario: null,
      tracks: [],
      times: [],
      lances: [],
      jogoAtual: {
        id: 'jogo-sintetico-sem-lances',
        lineup: { clockSnapshot: CLOCK_SINTETICO },
        post_match_event_log: [],
        collection_phase: null,
      },
    },
  ];
}

export function anotacaoDoJogo(jogo: JogoRevisaoWhatsApp): AnotacaoPublicacao {
  return {
    app: {
      lineup: {
        possessionSecondsWith: jogo.possessionSecondsWith,
        possessionSecondsWithout: jogo.possessionSecondsWithout,
      },
      estatisticas: null,
    },
  };
}

export function atletasSinteticosParaTroca(): string[] {
  return ['pendente', 'camisa 7 (sem elenco)', 'adversário'];
}
