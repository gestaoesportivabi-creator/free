import { parseLocalDateOnly } from './dateUtils';
import { selectSavedForFixture, type CollectedMatchRef } from './reopenRealtimeCollection';

export interface ScheduledFixture {
  id: string;
  date: string;
  opponent: string;
  time?: string;
  jogoId?: string | null;
}

export interface SavedFixtureRef {
  id?: string;
  date?: string;
  opponent?: string;
  competition?: string;
  time?: string;
  kickoffTime?: string;
  status?: string;
  postMatchEventCount?: number;
  postMatchEventLog?: unknown[] | null;
  lineup?: { kickoffTime?: string; clockSnapshot?: unknown } | null;
}

function kickoffAt(date: string | undefined, time: string | undefined): Date | null {
  const day = parseLocalDateOnly(date);
  if (Number.isNaN(day.getTime())) return null;
  const clock = String(time || '00:00').slice(0, 5);
  const [hoursRaw, minutesRaw] = clock.split(':').map(Number);
  const hours = Number.isFinite(hoursRaw) ? hoursRaw : 0;
  const minutes = Number.isFinite(minutesRaw) ? minutesRaw : 0;
  day.setHours(hours, minutes, 0, 0);
  return day;
}

/**
 * Partida da tabela sai de "futuras" quando a data e a hora já passaram,
 * ou quando o card tem jogoId / o mesmo horário de uma coleta salva.
 * Horário igual a agora continua futuro. Dois horários no mesmo dia não se arrastam.
 * Sem hora para decidir, o card fica até o fim do dia.
 */
export function splitChampionshipFixtures<T extends ScheduledFixture>(
  scheduled: T[],
  saved: SavedFixtureRef[],
  today: Date
): { past: T[]; future: T[] } {
  const past: T[] = [];
  const future: T[] = [];
  for (const match of scheduled) {
    const kickoff = kickoffAt(match.date, match.time);
    if (!kickoff) continue;
    const linked = selectSavedForFixture(
      {
        date: match.date,
        opponent: match.opponent,
        time: match.time,
        jogoId: match.jogoId,
      },
      saved as CollectedMatchRef[],
      { scheduled }
    );
    if (kickoff.getTime() < today.getTime() || linked) past.push(match);
    else future.push(match);
  }

  past.sort((a, b) => {
    const dateCompare = parseLocalDateOnly(b.date).getTime() - parseLocalDateOnly(a.date).getTime();
    if (dateCompare !== 0) return dateCompare;
    return (b.time || '').localeCompare(a.time || '');
  });
  future.sort((a, b) => {
    const dateCompare = parseLocalDateOnly(a.date).getTime() - parseLocalDateOnly(b.date).getTime();
    if (dateCompare !== 0) return dateCompare;
    return (a.time || '').localeCompare(b.time || '');
  });

  return { past, future };
}
