import type { PostMatchEvent } from '../types';
import { readShotOriginZone, shotOriginZoneLabel } from './shotCourtZones';

export interface PostMatchEventRow {
  id: string;
  time: string;
  period: string;
  player: string;
  action: string;
  zone: string;
}

function actionLabel(event: PostMatchEvent): string {
  const tipo = (event.tipo || '').trim();
  const subtipo = (event.subtipo || '').trim();
  if (tipo && subtipo && tipo.toLowerCase() !== subtipo.toLowerCase()) {
    return `${tipo} · ${subtipo}`;
  }
  return tipo || subtipo || event.action;
}

/** Uma linha por lance da fita, na ordem gravada. */
export function listPostMatchEvents(
  events: readonly PostMatchEvent[] | null | undefined,
  playerNameById?: Record<string, string>
): PostMatchEventRow[] {
  if (!events) return [];
  return events.map((event) => {
    const zoneId = readShotOriginZone(event.shotOriginZone);
    const named = (event.playerName || '').trim();
    const lookedUp = playerNameById?.[String(event.playerId || '').trim()] || '';
    return {
      id: event.id,
      time: event.time || '—',
      period: event.period || '—',
      player: named || lookedUp || '—',
      action: actionLabel(event),
      zone: zoneId ? shotOriginZoneLabel(zoneId) : '—',
    };
  });
}
