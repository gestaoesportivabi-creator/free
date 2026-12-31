import type { MatchRecord } from '../types';
import { isPersistedServerMatchId } from './matchIds';
import { preserveEncerradoStatus } from './matchStatus';

/**
 * Autosave de partida da lista ainda sem a fita local.
 * Log vazio sem deletedEventIds apagaria ou levaria 409; o campo sai do payload.
 * Exclusão real (deletedCount > 0) e fita já copiada para o estado local seguem no PUT.
 */
export function omitUnhydratedEventLog(
  match: Pick<MatchRecord, 'id' | 'postMatchEventLog' | 'postMatchEventCount'>,
  localEventCount: number,
  deletedCount: number
): boolean {
  const id = match.id != null ? String(match.id) : '';
  if (!isPersistedServerMatchId(id)) return false;
  if (localEventCount > 0 || deletedCount > 0) return false;
  // Sem o array não sabemos se o servidor tem fita (getById 404, stub, contagem 0).
  // Mandar [] apagaria ou levaria 409. Array vazio explícito é log hidratado de verdade.
  if (!Array.isArray(match.postMatchEventLog)) return true;
  return match.postMatchEventLog.length > 0;
}

/** A listagem não traz o array. Quem precisa da fita busca getById. */
export function matchNeedsEventLogFetch(
  match: Pick<MatchRecord, 'id' | 'postMatchEventLog' | 'postMatchEventCount' | 'goalsFor' | 'goalsAgainst'>,
): boolean {
  const id = match.id != null ? String(match.id) : '';
  if (!isPersistedServerMatchId(id)) return false;
  const count = match.postMatchEventCount ?? 0;
  const goals = (match.goalsFor ?? 0) + (match.goalsAgainst ?? 0);
  if (Array.isArray(match.postMatchEventLog)) {
    // Array vazio com contagem ou placar de gol ainda não é a fita. Busca o detalhe.
    if (match.postMatchEventLog.length === 0 && (count > 0 || goals > 0)) return true;
    if (count > match.postMatchEventLog.length) return true;
    return false;
  }
  return count > 0 || goals > 0;
}

/** A lista de gols ainda não pode dizer que não houve gol nosso. */
export function ourGoalsStillPending(
  match: Pick<MatchRecord, 'id' | 'postMatchEventLog' | 'postMatchEventCount' | 'goalsFor' | 'goalsAgainst'>,
  eventLogLoading: boolean,
): boolean {
  if (eventLogLoading || matchNeedsEventLogFetch(match)) return true;
  if (!Array.isArray(match.postMatchEventLog)) return true;
  return false;
}

/** Junta o detalhe (log + tempos de gol) sem perder campos só da lista, como a meta de desarmes. */
export function mergeMatchWithEventLog(listMatch: MatchRecord, full: MatchRecord): MatchRecord {
  const log = Array.isArray(full.postMatchEventLog) ? full.postMatchEventLog : listMatch.postMatchEventLog;
  return preserveEncerradoStatus(listMatch, {
    ...listMatch,
    ...full,
    id: full.id || listMatch.id,
    scoreTarget: full.scoreTarget ?? listMatch.scoreTarget,
    postMatchEventLog: log,
    postMatchEventCount: Array.isArray(log) ? log.length : listMatch.postMatchEventCount,
  });
}

/**
 * Atualiza só a partida salva. A lista continua em ordem de data decrescente
 * quando a partida é nova.
 */
export function replaceMatchInList(prev: MatchRecord[], saved: MatchRecord): MatchRecord[] {
  const savedId = saved.id != null ? String(saved.id) : '';
  if (!savedId) return prev;
  const idx = prev.findIndex((match) => String(match.id) === savedId);
  if (idx >= 0) {
    const next = prev.slice();
    next[idx] = mergeMatchWithEventLog(prev[idx], saved);
    return next;
  }
  const date = String(saved.date || '');
  let insertAt = prev.findIndex((match) => String(match.date || '') < date);
  if (insertAt < 0) insertAt = prev.length;
  const next = prev.slice();
  next.splice(insertAt, 0, saved);
  return next;
}
