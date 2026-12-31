export type EventCorrectionSnapshot = {
  type?: string;
  playerId?: string;
  playerName?: string;
  shotOriginZone?: string;
  time?: number;
  period?: string;
};

export type EventCorrection = {
  at: string;
  before: EventCorrectionSnapshot;
  after: EventCorrectionSnapshot;
};

export function snapshotForCorrection(event: EventCorrectionSnapshot): EventCorrectionSnapshot {
  return {
    type: event.type,
    playerId: event.playerId,
    playerName: event.playerName,
    shotOriginZone: event.shotOriginZone,
    time: event.time,
    period: event.period,
  };
}

/** Acrescenta a correção no próprio lance. A tabela de histórico ainda não existe. */
export function appendEventCorrection<T extends { corrections?: EventCorrection[] }>(
  event: T,
  before: EventCorrectionSnapshot,
  after: EventCorrectionSnapshot,
  at: string = new Date().toISOString(),
): T {
  const entry: EventCorrection = {
    at,
    before: snapshotForCorrection(before),
    after: snapshotForCorrection(after),
  };
  return {
    ...event,
    corrections: [...(event.corrections || []), entry],
  };
}

export function readEventCorrections(value: unknown): EventCorrection[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is EventCorrection => {
    if (!item || typeof item !== 'object') return false;
    const row = item as EventCorrection;
    return typeof row.at === 'string' && Boolean(row.before) && Boolean(row.after);
  });
}
