/**
 * Fonte única do ciclo de vida da partida.
 * Backend e front leem o mesmo enum. Valores antigos (disponivel, em_andamento,
 * encerrado, nao_executado) entram só na leitura, até o backfill.
 */

export const MATCH_STATUSES = [
  'AGENDADA',
  'EM_ANDAMENTO',
  'INTERVALO',
  'ENCERRADA',
  'FINALIZADA',
  'CANCELADA',
] as const;

export type MatchStatus = (typeof MATCH_STATUSES)[number];

export type LegacyMatchStatus = 'disponivel' | 'em_andamento' | 'encerrado' | 'nao_executado';

export type MatchStatusInput = MatchStatus | LegacyMatchStatus | string | null | undefined;

export type CalendarBadge = 'disponivel' | 'incompleto' | 'finalizado';

export interface MatchClockLike {
  state?: string;
  isRunning?: boolean;
  currentTimeSeconds?: number;
}

export interface MatchLifecycleLike {
  status?: MatchStatusInput;
  postMatchEventCount?: number;
  postMatchEventLog?: unknown[] | null;
  startedAt?: string | Date | null;
  endedAt?: string | Date | null;
  finalizedAt?: string | Date | null;
  collectionPhase?: number;
  teamStats?: {
    goals?: number;
    goalsConceded?: number;
    assists?: number;
    passesCorrect?: number;
    passesWrong?: number;
    shotsOnTarget?: number;
    shotsOffTarget?: number;
    tacklesWithBall?: number;
    tacklesWithoutBall?: number;
    tacklesCounterAttack?: number;
    transitionErrors?: number;
  } | null;
  playerStats?: Record<string, unknown> | null;
  lineup?: {
    clockSnapshot?: MatchClockLike | null;
    players?: string[];
    selectedPlayerIds?: string[];
  } | null;
}

const LEGACY_TO_CANONICAL: Record<string, MatchStatus> = {
  disponivel: 'AGENDADA',
  em_andamento: 'EM_ANDAMENTO',
  encerrado: 'FINALIZADA',
  nao_executado: 'CANCELADA',
};

export function isMatchStatus(value: unknown): value is MatchStatus {
  return typeof value === 'string' && (MATCH_STATUSES as readonly string[]).includes(value);
}

/** Aceita o enum novo e os quatro valores antigos. Qualquer outra coisa vira null. */
export function normalizeMatchStatus(value: MatchStatusInput): MatchStatus | null {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  if (isMatchStatus(raw)) return raw;
  return LEGACY_TO_CANONICAL[raw] ?? LEGACY_TO_CANONICAL[raw.toLowerCase()] ?? null;
}

export function eventCountOf(match: MatchLifecycleLike): number {
  if (Array.isArray(match.postMatchEventLog)) return match.postMatchEventLog.length;
  return match.postMatchEventCount ?? 0;
}

export function clockStateOf(match: MatchLifecycleLike): string | undefined {
  return match.lineup?.clockSnapshot?.state;
}

export function clockIsRunning(match: MatchLifecycleLike): boolean {
  const clock = match.lineup?.clockSnapshot;
  if (!clock) return false;
  if (clock.state === 'PRIMEIRO_TEMPO' || clock.state === 'SEGUNDO_TEMPO' || clock.state === 'SINCRONIZANDO') {
    return true;
  }
  return (
    clock.isRunning === true &&
    clock.state !== 'PRE_JOGO' &&
    clock.state !== 'PAUSADO' &&
    clock.state !== 'INTERVALO' &&
    clock.state !== 'ENCERRADO'
  );
}

export function collectionReallyStarted(match: MatchLifecycleLike): boolean {
  if (eventCountOf(match) > 0) return true;
  if (match.startedAt) return true;
  if (clockIsRunning(match)) return true;
  const clock = match.lineup?.clockSnapshot;
  if (!clock) return false;
  if (clock.state === 'INTERVALO' || clock.state === 'ENCERRADO') return true;
  return clock.state === 'PAUSADO' && (clock.currentTimeSeconds ?? 0) > 0;
}

function hasNonZeroStats(match: MatchLifecycleLike): boolean {
  const stats = match.teamStats;
  if (
    stats &&
    ((stats.goals ?? 0) > 0 ||
      (stats.goalsConceded ?? 0) > 0 ||
      (stats.assists ?? 0) > 0 ||
      (stats.passesCorrect ?? 0) > 0 ||
      (stats.passesWrong ?? 0) > 0 ||
      (stats.shotsOnTarget ?? 0) > 0 ||
      (stats.shotsOffTarget ?? 0) > 0 ||
      (stats.tacklesWithBall ?? 0) > 0 ||
      (stats.tacklesWithoutBall ?? 0) > 0 ||
      (stats.tacklesCounterAttack ?? 0) > 0 ||
      (stats.transitionErrors ?? 0) > 0)
  ) {
    return true;
  }
  return Object.keys(match.playerStats || {}).length > 0;
}

function hasCollectedSignals(match: MatchLifecycleLike): boolean {
  if (collectionReallyStarted(match)) return true;
  if (clockStateOf(match) === 'ENCERRADO') return true;
  if (clockStateOf(match) === 'INTERVALO') return true;
  return hasNonZeroStats(match);
}

/**
 * Status canônico. Partida que nunca começou fica AGENDADA, mesmo se a coluna
 * antiga gravou `em_andamento`.
 */
function storedIs(stored: MatchStatus | null, ...values: MatchStatus[]): boolean {
  return stored != null && values.includes(stored);
}

export function resolveMatchStatus(match: MatchLifecycleLike): MatchStatus {
  const stored = normalizeMatchStatus(match.status);
  const clock = clockStateOf(match);
  const events = eventCountOf(match);

  if (stored === 'CANCELADA') return 'CANCELADA';
  if (stored === 'FINALIZADA' || match.finalizedAt) return 'FINALIZADA';

  if (stored === 'ENCERRADA' || (clock === 'ENCERRADO' && events > 0 && stored !== 'EM_ANDAMENTO' && stored !== 'INTERVALO')) {
    if (stored === 'AGENDADA' && clock === 'ENCERRADO' && events > 0) return 'FINALIZADA';
    if (stored === 'ENCERRADA' || match.endedAt) return 'ENCERRADA';
  }

  if (clock === 'INTERVALO' || stored === 'INTERVALO') {
    if (collectionReallyStarted(match) || stored === 'INTERVALO') return 'INTERVALO';
  }

  if (clock === 'ENCERRADO' && events > 0) {
    if (storedIs(stored, 'EM_ANDAMENTO', 'INTERVALO', 'ENCERRADA')) return 'ENCERRADA';
    if (stored === 'AGENDADA') return 'FINALIZADA';
  }

  if (stored === 'EM_ANDAMENTO') {
    if (!hasCollectedSignals(match) && !match.startedAt) return 'AGENDADA';
    return 'EM_ANDAMENTO';
  }

  if (stored === 'AGENDADA') return 'AGENDADA';

  if ((match.collectionPhase === 1 || match.collectionPhase === 2) && hasCollectedSignals(match)) {
    if (clock === 'INTERVALO') return 'INTERVALO';
    if (clock === 'ENCERRADO' && events > 0) return 'ENCERRADA';
    return 'EM_ANDAMENTO';
  }
  if (events > 0 || hasNonZeroStats(match)) return 'FINALIZADA';
  return 'AGENDADA';
}

export function isFinalizedStatus(status: MatchStatusInput): boolean {
  return normalizeMatchStatus(status) === 'FINALIZADA';
}

export function isLiveStatus(status: MatchStatusInput): boolean {
  const canonical = normalizeMatchStatus(status);
  return canonical === 'EM_ANDAMENTO' || canonical === 'INTERVALO';
}

export function isScheduledStatus(status: MatchStatusInput): boolean {
  const canonical = normalizeMatchStatus(status);
  return canonical === 'AGENDADA' || canonical === 'CANCELADA' || canonical == null;
}

/** Selo do calendário e de Dados do Jogo. */
export function calendarBadgeForMatch(match: MatchLifecycleLike): CalendarBadge {
  const status = resolveMatchStatus(match);
  if (status === 'FINALIZADA') return 'finalizado';
  if (status === 'CANCELADA' || status === 'AGENDADA') return 'disponivel';
  if (status === 'ENCERRADA' || status === 'EM_ANDAMENTO' || status === 'INTERVALO') {
    return hasCollectedSignals(match) ? 'incompleto' : 'disponivel';
  }
  return 'disponivel';
}

export function collectionCountsAsFinalized(match: MatchLifecycleLike): boolean {
  return resolveMatchStatus(match) === 'FINALIZADA';
}

/**
 * Gravação. FINALIZADA não regride. `disponivel` com relógio encerrado e fita
 * vira FINALIZADA. Coleta com relógio ENCERRADO e fita, ainda sem o botão
 * Finalizar, fica ENCERRADA.
 */
export function statusToPersist(
  existingStatus: MatchStatusInput,
  incomingStatus: MatchStatusInput,
  hints?: { clockState?: unknown; eventCount?: number }
): MatchStatus | undefined {
  if (incomingStatus === undefined) return undefined;
  const existing = normalizeMatchStatus(existingStatus);
  const incoming = normalizeMatchStatus(incomingStatus);
  if (!incoming && incomingStatus !== undefined && incomingStatus !== null && String(incomingStatus).trim() !== '') {
    return undefined;
  }
  if (!incoming) return undefined;

  if (existing === 'FINALIZADA') return 'FINALIZADA';
  if (incoming === 'FINALIZADA') return 'FINALIZADA';
  if (incoming === 'CANCELADA') return 'CANCELADA';

  const finishedCollection = hints?.clockState === 'ENCERRADO' && (hints.eventCount ?? 0) > 0;
  if (finishedCollection && incoming === 'AGENDADA') return 'FINALIZADA';
  if (finishedCollection && (incoming === 'EM_ANDAMENTO' || incoming === 'INTERVALO' || incoming === 'ENCERRADA')) {
    return 'ENCERRADA';
  }

  if (incoming === 'EM_ANDAMENTO' && (hints?.eventCount ?? 0) === 0 && hints?.clockState === 'PRE_JOGO') {
    return 'AGENDADA';
  }

  return incoming;
}

export function timestampsForStatus(
  status: MatchStatus,
  previous: { startedAt?: Date | string | null; endedAt?: Date | string | null; finalizedAt?: Date | string | null },
  now: Date = new Date()
): { startedAt: Date | null; endedAt: Date | null; finalizedAt: Date | null } {
  const startedAt = previous.startedAt ? new Date(previous.startedAt) : null;
  const endedAt = previous.endedAt ? new Date(previous.endedAt) : null;
  const finalizedAt = previous.finalizedAt ? new Date(previous.finalizedAt) : null;

  if (status === 'AGENDADA' || status === 'CANCELADA') {
    return { startedAt, endedAt, finalizedAt };
  }
  const nextStarted = startedAt ?? now;
  if (status === 'EM_ANDAMENTO' || status === 'INTERVALO') {
    return { startedAt: nextStarted, endedAt: null, finalizedAt: null };
  }
  if (status === 'ENCERRADA') {
    return { startedAt: nextStarted, endedAt: endedAt ?? now, finalizedAt: null };
  }
  return { startedAt: nextStarted, endedAt: endedAt ?? now, finalizedAt: finalizedAt ?? now };
}

/** Lista de lances. JSON em texto, objeto ou nulo viram array. */
export function asEventLogList<T = unknown>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}
