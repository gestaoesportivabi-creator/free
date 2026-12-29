import type { PostMatchEvent } from '../types';
import { readShotOriginZone, shotOriginZoneLabel } from './shotCourtZones';

export interface PostMatchEventRow {
  id: string;
  time: string;
  period: string;
  player: string;
  action: string;
  zone: string;
  assist: string;
}

function isConcededGoal(event: PostMatchEvent): boolean {
  if (event.action !== 'goal' && event.tipo !== 'Gol') return false;
  return event.isOpponentGoal === true || event.subtipo === 'Contra' || event.subtipo === 'Sofrido';
}

function isTackle(event: PostMatchEvent): boolean {
  if (event.action === 'tackle') return true;
  return (event.tipo || '').toLowerCase().includes('desarme');
}

function actionLabel(event: PostMatchEvent): string {
  if (isConcededGoal(event)) {
    return event.subtipo === 'Contra' ? 'Gol contra' : 'Gol sofrido';
  }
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
    const assistLookedUp = playerNameById?.[String(event.assistPlayerId || '').trim()] || '';
    const assistNamed = (event.assistPlayerName || '').trim();
    const assist = event.type === 'goal' || event.action === 'goal'
      ? (assistLookedUp || assistNamed || '')
      : '';
    return {
      id: event.id,
      time: event.time || '—',
      period: event.period || '—',
      player: lookedUp || named || '—',
      action: actionLabel(event),
      zone: zoneId
        ? shotOriginZoneLabel(zoneId)
        : isConcededGoal(event)
          ? 'Sem região · entra na contagem e fica fora do mapa'
          : isTackle(event)
            ? 'Ficou sem região'
            : '—',
      assist,
    };
  });
}
