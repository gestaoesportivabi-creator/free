import { findSavedMatchForAgenda, type CalendarSavedMatch } from './calendarListStatus';
import { isPersistedServerMatchId } from './matchIds';
import type { OpenPrepRequest } from './prepReopen';

export interface ChampionshipPrepMatch {
  id: string;
  date: string;
  opponent: string;
  competition?: string;
  time?: string;
  location?: string;
  jogoId?: string | null;
}

/**
 * Abre o fluxo atual em Dados do Jogo (preparação ou coleta já gravada).
 * Não devolve os campos do input manual legado.
 */
export function championshipPrepOpenRequest(
  match: ChampionshipPrepMatch,
  savedMatches: CalendarSavedMatch[],
  agendas?: ChampionshipPrepMatch[]
): OpenPrepRequest {
  const linked = findSavedMatchForAgenda(match, savedMatches, agendas);
  const savedId = linked?.id ? String(linked.id).trim() : '';
  const matchId = savedId && isPersistedServerMatchId(savedId) ? savedId : '';
  const agendaMatchId = String(match.id || '').trim();
  return {
    ...(matchId ? { matchId } : {}),
    ...(agendaMatchId ? { agendaMatchId } : {}),
  };
}
