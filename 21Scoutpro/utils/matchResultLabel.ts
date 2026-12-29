import type { MatchRecord } from '../types';
import { isLiveStatus, resolveMatchStatus } from '../contracts/matchLifecycle';
import { collectionReallyStarted, type CalendarBadgeMatch } from './calendarListStatus';

function showsAsLive(status: MatchRecord['status'] | undefined, match?: CalendarBadgeMatch): boolean {
  if (!match) return isLiveStatus(status);
  const canonical = resolveMatchStatus({ ...match, status: match.status ?? status });
  if (!isLiveStatus(canonical) && canonical !== 'ENCERRADA') return false;
  return collectionReallyStarted(match) || canonical === 'INTERVALO' || canonical === 'ENCERRADA';
}

/** Partida ainda em coleta não tem resultado. Vitória, derrota e empate só depois do fim. */
export function matchResultLabel(
  status: MatchRecord['status'] | undefined,
  result: MatchRecord['result'] | undefined,
  match?: CalendarBadgeMatch
): string {
  if (showsAsLive(status, match)) return 'Em andamento';
  if (isLiveStatus(status) || resolveMatchStatus({ status }) === 'EM_ANDAMENTO') return 'Disponível';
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
  if (isLiveStatus(status)) return 'none';
  if (result === 'V') return 'win';
  if (result === 'D') return 'loss';
  if (result === 'E') return 'draw';
  return 'none';
}
