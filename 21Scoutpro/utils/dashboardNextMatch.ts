import type { ChampionshipMatch, MatchRecord } from '../types';
import {
  collectionCountsAsFinalized,
  findSavedMatchForAgenda,
  hasCollectedMatchSignals,
} from './calendarListStatus';
import { splitChampionshipFixtures } from './championshipMatchBuckets';

export type DashboardNextMatch = ChampionshipMatch & { dateTime: Date };

function kickoffAt(date: string | undefined, time: string | undefined): Date | null {
  const day = String(date || '').trim().slice(0, 10);
  const [year, month, dayNum] = day.split('-').map(Number);
  if (!year || !month || !dayNum) return null;
  const clock = String(time || '00:00').slice(0, 5);
  const [hoursRaw, minutesRaw] = clock.split(':').map(Number);
  const hours = Number.isFinite(hoursRaw) ? hoursRaw : 0;
  const minutes = Number.isFinite(minutesRaw) ? minutesRaw : 0;
  const when = new Date(year, month - 1, dayNum, hours, minutes);
  return Number.isNaN(when.getTime()) ? null : when;
}

function createdAtMs(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function savedKickoff(match: MatchRecord): string {
  return String(match.kickoffTime || match.lineup?.kickoffTime || '').slice(0, 5);
}

/** Coleta já começou e ainda não encerrou. Pré-jogo parado não entra. */
export function isMatchInProgress(match: MatchRecord): boolean {
  if (collectionCountsAsFinalized(match)) return false;
  const state = match.lineup?.clockSnapshot?.state;
  if (state && state !== 'PRE_JOGO' && state !== 'ENCERRADO') return true;
  return match.status === 'em_andamento' && hasCollectedMatchSignals(match);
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
    if (!isMatchInProgress(saved)) continue;
    const linked = agendaForSaved(saved, agenda, matches);
    const date = linked?.date || saved.date;
    const time = linked?.time || savedKickoff(saved);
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
    // Pré-jogo cujo horário já passou não é o próximo, mesmo no dia de hoje.
    if (dateTime.getTime() <= now.getTime()) continue;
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
