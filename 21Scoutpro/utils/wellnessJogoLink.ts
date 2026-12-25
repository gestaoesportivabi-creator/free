import { findSavedMatchForAgenda, type CalendarSavedMatch } from './calendarListStatus';
import { isPersistedServerMatchId } from './matchIds';

export interface WellnessAgendaMatch {
  id: string;
  date: string;
  opponent: string;
  competition?: string;
  time?: string;
  jogoId?: string | null;
}

function persistedId(value: string | null | undefined): string {
  const id = String(value || '').trim();
  return id && isPersistedServerMatchId(id) ? id : '';
}

/**
 * PSE/PSR grava em `jogos`, não em `campeonatos_jogos`.
 * O id da agenda não é o id do jogo. Sem vínculo único, devolve vazio
 * para não gravar a PSE no card errado.
 */
export function resolveWellnessJogoId(
  match: WellnessAgendaMatch,
  savedMatches: CalendarSavedMatch[],
  agendas?: WellnessAgendaMatch[]
): string {
  const linked = persistedId(match.jogoId);
  if (linked) return linked;

  const saved = findSavedMatchForAgenda(match, savedMatches, agendas);
  const savedId = persistedId(saved?.id);
  if (savedId && savedId !== match.id) return savedId;

  const day = String(match.date || '').slice(0, 10);
  const name = String(match.opponent || '').trim().toLowerCase();
  if (!day || !name) return '';
  const pool = savedMatches.filter((row) => {
    const id = persistedId(row.id);
    if (!id || id === match.id) return false;
    const rowDay = String(row.date || '').slice(0, 10);
    const rowName = String(row.opponent || '').trim().toLowerCase();
    return rowDay === day && rowName === name;
  });
  return pool.length === 1 ? persistedId(pool[0].id) : '';
}

export function savedJogoIdFromBulk(data: unknown): string {
  if (!Array.isArray(data)) return '';
  for (const row of data) {
    if (!row || typeof row !== 'object') continue;
    const jogoId = (row as { jogoId?: unknown }).jogoId;
    if (typeof jogoId === 'string' && persistedId(jogoId)) return jogoId.trim();
  }
  return '';
}
