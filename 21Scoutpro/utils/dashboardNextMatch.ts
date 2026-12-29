import type { ChampionshipMatch, MatchRecord } from '../types';
import {
  collectionCountsAsFinalized,
  collectionReallyStarted,
  findSavedMatchForAgenda,
} from './calendarListStatus';
import { splitChampionshipFixtures } from './championshipMatchBuckets';
import { parseLocalDateOnly } from './dateUtils';

export type DashboardNextMatch = ChampionshipMatch & { dateTime: Date };

function kickoffAt(date: string | undefined, time: string | undefined): Date | null {
  const when = parseLocalDateOnly(date);
  if (Number.isNaN(when.getTime())) return null;
  const clock = String(time || '00:00').slice(0, 5);
  const [hoursRaw, minutesRaw] = clock.split(':').map(Number);
  const hours = Number.isFinite(hoursRaw) ? hoursRaw : 0;
  const minutes = Number.isFinite(minutesRaw) ? minutesRaw : 0;
  when.setHours(hours, minutes, 0, 0);
  return when;
}

function createdAtMs(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function savedKickoff(match: MatchRecord): string {
  return String(match.kickoffTime || match.lineup?.kickoffTime || '').slice(0, 5);
}

/** Janela em que uma coleta iniciada ainda segura o cartão de próximo jogo. */
export const LIVE_MATCH_WINDOW_MS = 6 * 60 * 60 * 1000;

function startedAt(match: MatchRecord, date: string | undefined, time: string | undefined): Date | null {
  const clock = String(time || savedKickoff(match) || '').slice(0, 5);
  if (clock) {
    const kickoff = kickoffAt(date || match.date, clock);
    if (kickoff) return kickoff;
  }
  if (match.createdAt) {
    const created = new Date(match.createdAt);
    if (!Number.isNaN(created.getTime())) return created;
  }
  return null;
}

/**
 * Em andamento só com coleta realmente iniciada (lance ou cronômetro rodando)
 * e início há menos de cerca de 6 horas. Partida vencida sem lance fica de fora.
 */
export function isMatchInProgress(match: MatchRecord, now: Date = new Date(), kickoff?: { date?: string; time?: string }): boolean {
  if (collectionCountsAsFinalized(match)) return false;
  if (match.status === 'encerrado') return false;
  if (!collectionReallyStarted(match)) return false;
  const start = startedAt(match, kickoff?.date, kickoff?.time);
  if (!start) return false;
  const age = now.getTime() - start.getTime();
  return age <= LIVE_MATCH_WINDOW_MS;
}

function agendaForSaved(saved: MatchRecord, agenda: ChampionshipMatch[], matches: MatchRecord[]): ChampionshipMatch | null {
  return agenda.find((item) => findSavedMatchForAgenda(item, matches, agenda)?.id === saved.id) ?? null;
}

/**
 * Próximo jogo do painel, no mesmo critério do calendário:
 * futuro ou em andamento; pré-jogo que já passou fica de fora;
 * no mesmo horário, vale a partida criada por último.
 */
export function selectDashboardNextMatch(
  agenda: ChampionshipMatch[],
  matches: MatchRecord[],
  now: Date
): DashboardNextMatch | null {
  const candidates: Array<DashboardNextMatch & { inProgress: boolean; createdMs: number }> = [];

  for (const saved of matches) {
    const linked = agendaForSaved(saved, agenda, matches);
    const date = linked?.date || saved.date;
    const time = linked?.time || savedKickoff(saved);
    if (!isMatchInProgress(saved, now, { date, time })) continue;
    const dateTime = kickoffAt(date, time) ?? now;
    candidates.push({
      id: linked?.id || '',
      date,
      time: time || '',
      team: linked?.team || '',
      opponent: linked?.opponent || saved.opponent,
      competition: linked?.competition || saved.competition || '',
      location: linked?.location || saved.location,
      scoreTarget: linked?.scoreTarget || saved.scoreTarget,
      jogoId: linked?.jogoId ?? saved.id,
      createdAt: linked?.createdAt || saved.createdAt,
      dateTime,
      inProgress: true,
      createdMs: createdAtMs(linked?.createdAt || saved.createdAt),
    });
  }

  const future = splitChampionshipFixtures(agenda, matches, now).future;
  for (const item of future) {
    const dateTime = kickoffAt(item.date, item.time);
    if (!dateTime) continue;
    // Pré-jogo cujo horário já passou não é o próximo. Horário igual a agora fica.
    if (dateTime.getTime() < now.getTime()) continue;
    if (candidates.some((candidate) => candidate.id === item.id)) continue;
    candidates.push({
      ...item,
      dateTime,
      inProgress: false,
      createdMs: createdAtMs(item.createdAt),
    });
  }

  candidates.sort((a, b) => {
    if (a.inProgress !== b.inProgress) return a.inProgress ? -1 : 1;
    const timeDiff = a.dateTime.getTime() - b.dateTime.getTime();
    if (timeDiff !== 0) return timeDiff;
    return b.createdMs - a.createdMs;
  });

  const next = candidates[0];
  if (!next) return null;
  const { inProgress: _inProgress, createdMs: _createdMs, ...match } = next;
  return match;
}
