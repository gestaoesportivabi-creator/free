import type { MatchRecord } from '../types';
import { collectionReallyStarted, type CalendarBadgeMatch } from './calendarListStatus';

function showsAsLive(status: MatchRecord['status'] | undefined, match?: CalendarBadgeMatch): boolean {
  if (status !== 'em_andamento') return false;
  if (!match) return true;
  return collectionReallyStarted(match);
}

/** Partida ainda em coleta não tem resultado. Vitória, derrota e empate só depois do fim. */
export function matchResultLabel(
  status: MatchRecord['status'] | undefined,
  result: MatchRecord['result'] | undefined,
  match?: CalendarBadgeMatch
): string {
  if (showsAsLive(status, match)) return 'Em andamento';
  if (status === 'em_andamento') return 'Disponível';
  if (result === 'V') return 'Vitória';
  if (result === 'D') return 'Derrota';
  if (result === 'E') return 'Empate';
  return 'Sem informação';
}

export function matchResultTone(
  status: MatchRecord['status'] | undefined,
  result: MatchRecord['result'] | undefined,
  match?: CalendarBadgeMatch
): 'live' | 'win' | 'loss' | 'draw' | 'none' {
  if (showsAsLive(status, match)) return 'live';
  if (status === 'em_andamento') return 'none';
  if (result === 'V') return 'win';
  if (result === 'D') return 'loss';
  if (result === 'E') return 'draw';
  return 'none';
}
