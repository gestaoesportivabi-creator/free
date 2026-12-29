/**
 * Adapter para transformar dados de jogos do PostgreSQL para formato MatchRecord do frontend
 * Aplicar ajuste recomendado da Seção 11.2.C (item 13)
 */

import { MatchRecord, MatchStats } from '../types/frontend';
import { derivedShotsOnTarget } from '../services/shotsOnTarget';
import { asEventLogList, resolveMatchStatus } from '../contracts/matchLifecycle';

function readEventLog(value: unknown): unknown[] | null {
  if (value == null) return null;
  return asEventLogList(value);
}

// Tipos do banco de dados (Prisma retorna camelCase)
interface JogoDB {
  id: string;
  equipeId: string;
  adversario: string;
  data: Date | string;
  campeonato?: string | null;
  competicaoId?: string | null;
  local?: string | null;
  resultado?: string | null;
  golsPro: number;
  golsContra: number;
  videoUrl?: string | null;
  postMatchEventLog?: unknown;
  playerRelationships?: unknown;
  lineup?: unknown;
  substitutionHistory?: unknown;
  status?: string | null;
  collectionPhase?: number;
  startedAt?: Date | string | null;
  endedAt?: Date | string | null;
  finalizedAt?: Date | string | null;
  createdAt: Date | string;
}

interface JogoEstatisticaEquipeDB {
  id: string;
  jogoId: string;
  minutosJogados: number;
  gols: number;
  golsSofridos: number;
  assistencias: number;
  cartoesAmarelos: number;
  cartoesVermelhos: number;
  passesCorretos: number;
  passesErrados: number;
  passesErradosTransicao: number;
  desarmesComBola: number;
  desarmesContraAtaque: number;
  desarmesSemBola: number;
  chutesNoGol: number;
  chutesFora: number;
  rpePartida?: number | null;
  golsMarcadosJogoAberto: number;
  golsMarcadosBolaParada: number;
  golsSofridosJogoAberto: number;
  golsSofridosBolaParada: number;
}

interface JogoEstatisticaJogadorDB {
  id: string;
  jogoId: string;
  jogadorId: string;
  minutosJogados: number;
  gols: number;
  golsSofridos: number;
  assistencias: number;
  cartoesAmarelos: number;
  cartoesVermelhos: number;
  passesCorretos: number;
  passesErrados: number;
  passesErradosTransicao: number;
  desarmesComBola: number;
  desarmesContraAtaque: number;
  desarmesSemBola: number;
  chutesNoGol: number;
  chutesFora: number;
  rpePartida?: number | null;
  golsMarcadosJogoAberto: number;
  golsMarcadosBolaParada: number;
  golsSofridosJogoAberto: number;
  golsSofridosBolaParada: number;
}

/**
 * Transforma estatísticas do banco para formato MatchStats do frontend
 */
function transformStatsToMatchStats(stat: JogoEstatisticaJogadorDB | JogoEstatisticaEquipeDB): MatchStats {
  const base: MatchStats = {
    goals: stat.gols,
    assists: stat.assistencias,
    passesCorrect: stat.passesCorretos,
    passesWrong: stat.passesErrados,
    shotsOnTarget: stat.chutesNoGol,
    shotsOffTarget: stat.chutesFora,
    tacklesWithBall: stat.desarmesComBola,
    tacklesWithoutBall: stat.desarmesSemBola,
    tacklesCounterAttack: stat.desarmesContraAtaque,
    transitionErrors: stat.passesErradosTransicao,
    yellowCards: stat.cartoesAmarelos,
    redCards: stat.cartoesVermelhos,
  };
  if ('minutosJogados' in stat) base.minutesPlayed = stat.minutosJogados;
  if (typeof stat.rpePartida === 'number' && Number.isFinite(stat.rpePartida)) {
    base.rpeMatch = stat.rpePartida;
  }
  if ('golsSofridos' in stat) base.goalsConceded = stat.golsSofridos;
  return base;
}

export interface TransformMatchOptions {
  /**
   * Listagem omite o log. getById, create e update mantêm o array completo.
   * Default: true.
   */
  includeEventLog?: boolean;
  /** Contagem já calculada no SQL, usada quando o log não vem na linha. */
  postMatchEventCount?: number;
}

/**
 * Transforma jogo do banco de dados para formato MatchRecord do frontend
 */
export function transformMatchToFrontend(
  jogo: JogoDB,
  estatisticasJogadores: JogoEstatisticaJogadorDB[],
  estatisticasEquipe?: JogoEstatisticaEquipeDB,
  options?: TransformMatchOptions
): MatchRecord {
  // Transformar playerStats em objeto aninhado por jogadorId
  const playerStats: { [playerId: string]: MatchStats } = {};
  estatisticasJogadores.forEach((stat) => {
    playerStats[stat.jogadorId] = transformStatsToMatchStats(stat);
  });

  // Transformar teamStats
  const teamStats: MatchStats = estatisticasEquipe
    ? transformStatsToMatchStats(estatisticasEquipe)
    : {
        goals: jogo.golsPro,
        goalsConceded: jogo.golsContra,
        minutesPlayed: 40,
        assists: 0,
        passesCorrect: 0,
        passesWrong: 0,
        shotsOnTarget: 0,
        shotsOffTarget: 0,
        tacklesWithBall: 0,
        tacklesWithoutBall: 0,
        tacklesCounterAttack: 0,
        transitionErrors: 0,
      };

  // Formatar data para string YYYY-MM-DD (sem conversão UTC)
  // O PostgreSQL armazena @db.Date como meia-noite UTC, mas representa uma data local.
  // Usando toISOString() o dia pode ficar errado em fusos negativos (ex: Brasil UTC-3).
  let dateStr: string;
  if (typeof jogo.data === 'string') {
    dateStr = jogo.data.slice(0, 10); // 'YYYY-MM-DD' ou 'YYYY-MM-DDT...'
  } else {
    // Date object: extrair componentes SEM converter para UTC
    // Para @db.Date, Prisma entrega Date em UTC meia-noite.
    // Precisamos do valor UTC (que é o dia correto salvo no DB).
    const y = jogo.data.getUTCFullYear();
    const m = String(jogo.data.getUTCMonth() + 1).padStart(2, '0');
    const d = String(jogo.data.getUTCDate()).padStart(2, '0');
    dateStr = `${y}-${m}-${d}`;
  }

  const result: MatchRecord = {
    id: jogo.id,
    opponent: jogo.adversario,
    date: dateStr,
    result: (jogo.resultado as 'V' | 'D' | 'E') || 'E',
    goalsFor: jogo.golsPro,
    goalsAgainst: jogo.golsContra,
    competition: jogo.campeonato || undefined,
    location: (jogo as { local?: string }).local || undefined,
    playerStats,
    teamStats,
    status: resolveMatchStatus({
      status: jogo.status,
      postMatchEventLog: Array.isArray(jogo.postMatchEventLog) ? jogo.postMatchEventLog : undefined,
      lineup: jogo.lineup as MatchRecord['lineup'],
      collectionPhase: jogo.collectionPhase,
      startedAt: jogo.startedAt,
      endedAt: jogo.endedAt,
      finalizedAt: jogo.finalizedAt,
    }),
  };
  const iso = (value: Date | string | null | undefined): string | null | undefined => {
    if (value == null) return value;
    return value instanceof Date ? value.toISOString() : String(value);
  };
  result.startedAt = iso(jogo.startedAt) ?? null;
  result.endedAt = iso(jogo.endedAt) ?? null;
  result.finalizedAt = iso(jogo.finalizedAt) ?? null;
  if (jogo.createdAt) {
    result.createdAt = jogo.createdAt instanceof Date ? jogo.createdAt.toISOString() : String(jogo.createdAt);
  }
  const cp = jogo.collectionPhase;
  if (cp === 0 || cp === 1 || cp === 2) {
    result.collectionPhase = cp as 0 | 1 | 2;
  }
  const includeEventLog = options?.includeEventLog !== false;
  const eventLog = readEventLog(jogo.postMatchEventLog);
  if (includeEventLog) {
    // getById, create e update sempre devolvem a lista, mesmo vazia.
    // Sem o campo, a conferência da fita acha que a leitura não trouxe os lances.
    result.postMatchEventLog = asEventLogList(eventLog ?? jogo.postMatchEventLog) as MatchRecord['postMatchEventLog'];
  }
  if (eventLog && includeEventLog) {
    result.postMatchEventCount = eventLog.length;
  } else if (typeof options?.postMatchEventCount === 'number') {
    result.postMatchEventCount = options.postMatchEventCount;
  }
  if (jogo.playerRelationships) result.playerRelationships = jogo.playerRelationships as MatchRecord['playerRelationships'];
  if (jogo.lineup) result.lineup = jogo.lineup as MatchRecord['lineup'];
  const posse = result.lineup as { possessionSecondsWith?: unknown; possessionSecondsWithout?: unknown } | undefined;
  const posseSeconds = (value: unknown): number | undefined => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return undefined;
    return Math.floor(n);
  };
  const withBall = posseSeconds(posse?.possessionSecondsWith);
  const withoutBall = posseSeconds(posse?.possessionSecondsWithout);
  if (withBall !== undefined) result.possessionSecondsWith = withBall;
  if (withoutBall !== undefined) result.possessionSecondsWithout = withoutBall;
  if (jogo.substitutionHistory) result.substitutionHistory = jogo.substitutionHistory as MatchRecord['substitutionHistory'];

  // Derivar goalTimes e goalsConcededTimes do postMatchEventLog para os gráficos de gols por período.
  // A listagem não carrega o log: o service grava os mesmos tempos a partir da query agregada.
  const loggedEvents = includeEventLog ? readEventLog(result.postMatchEventLog) : null;
  if (loggedEvents && Array.isArray(loggedEvents)) {
    const goalTimes: Array<{ time: string; method?: string }> = [];
    const goalsConcededTimes: Array<{ time: string; method?: string }> = [];
    for (const ev of loggedEvents) {
      const e = ev as { action?: string; time?: string; period?: string; isOpponentGoal?: boolean; goalMethod?: string; subtipo?: string };
      if (e.action !== 'goal' || !e.time) continue;
      const timeStr = typeof e.time === 'string' ? e.time : String(e.time);
      const period = e.period || '1T';
      const entry = { time: `${timeStr} (${period})`, method: e.goalMethod?.trim() || undefined };
      if (e.isOpponentGoal || e.subtipo === 'Contra' || e.subtipo === 'Sofrido') {
        goalsConcededTimes.push(entry);
      } else {
        goalTimes.push(entry);
      }
    }
    if (goalTimes.length > 0) result.teamStats.goalTimes = goalTimes;
    if (goalsConcededTimes.length > 0) result.teamStats.goalsConcededTimes = goalsConcededTimes;
  }

  const derivedShots = derivedShotsOnTarget(result.postMatchEventLog);
  if (derivedShots) {
    result.teamStats.shotsOnTarget = derivedShots.team;
    for (const [playerId, stats] of Object.entries(result.playerStats)) {
      stats.shotsOnTarget = derivedShots.byPlayer[playerId] ?? 0;
    }
  }

  return result;
}

/**
 * Transforma array de jogos para formato do frontend
 */
export function transformMatchesToFrontend(
  jogos: JogoDB[],
  estatisticasJogadoresMap: Map<string, JogoEstatisticaJogadorDB[]>,
  estatisticasEquipeMap: Map<string, JogoEstatisticaEquipeDB>
): MatchRecord[] {
  return jogos.map((jogo) => {
    const estatisticasJogadores = estatisticasJogadoresMap.get(jogo.id) || [];
    const estatisticasEquipe = estatisticasEquipeMap.get(jogo.id);
    return transformMatchToFrontend(jogo, estatisticasJogadores, estatisticasEquipe);
  });
}

