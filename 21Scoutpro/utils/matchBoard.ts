import type { ChampionshipMatch, MatchRecord } from '../types';
import { calendarBadgeForSavedMatch, calendarBadgeForScheduled, type CalendarBadge } from './calendarListStatus';
import { selectDashboardNextMatch, type DashboardNextMatch } from './dashboardNextMatch';

export interface MatchBoard {
  nextMatch: DashboardNextMatch | null;
  badgeForSaved: (match: MatchRecord) => CalendarBadge;
  badgeForScheduled: (linked: MatchRecord | null | undefined) => CalendarBadge;
}

/**
 * Próximo jogo, calendário e Dados do Jogo leem o mesmo ciclo de vida.
 */
export function resolveMatchBoard(
  agenda: ChampionshipMatch[],
  matches: MatchRecord[],
  now: Date = new Date()
): MatchBoard {
  return {
    nextMatch: selectDashboardNextMatch(agenda, matches, now),
    badgeForSaved: (match) => calendarBadgeForSavedMatch(match),
    badgeForScheduled: (linked) => calendarBadgeForScheduled(linked),
  };
}
