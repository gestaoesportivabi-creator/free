import type { MatchRecord } from '../types';

/** Outra aba escuta este sinal e recarrega a lista de jogos. */
export const MATCHES_DIRTY_KEY = 'scout21_matches_dirty';

const FINALIZED_MATCH_KEY = 'scout21_finalized_match_payload';

export function markMatchesDirty(): void {
  try {
    localStorage.setItem(MATCHES_DIRTY_KEY, String(Date.now()));
  } catch {
    /* ignore quota */
  }
}

/** Guarda a partida recém-finalizada para a mesma aba aplicar antes do GET. */
export function stashFinalizedMatch(match: MatchRecord): void {
  const id = String(match.id || '').trim();
  if (!id) return;
  try {
    sessionStorage.setItem(
      FINALIZED_MATCH_KEY,
      JSON.stringify({ ...match, id, status: 'encerrado' })
    );
  } catch {
    /* ignore quota */
  }
  markMatchesDirty();
}

export function peekFinalizedMatch(): MatchRecord | null {
  try {
    const raw = sessionStorage.getItem(FINALIZED_MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MatchRecord;
    if (!parsed?.id) return null;
    return { ...parsed, status: 'encerrado' };
  } catch {
    return null;
  }
}

export function consumeFinalizedMatch(): MatchRecord | null {
  const parsed = peekFinalizedMatch();
  try {
    sessionStorage.removeItem(FINALIZED_MATCH_KEY);
  } catch {
    /* ignore */
  }
  return parsed;
}

/** A análise abre com a partida guardada, sem esperar a lista inteira. */
export function analysisHandoffReady(pendingId: string | null, stashed: MatchRecord | null): boolean {
  const id = String(pendingId || '').trim();
  return Boolean(id && stashed && String(stashed.id) === id);
}

/** Partida da análise: a cópia recém-finalizada, ou a lista se essa cópia não existir. */
export function matchForPendingAnalysis(
  pendingId: string | null,
  matches: readonly MatchRecord[] | null | undefined,
  stashed: MatchRecord | null,
): MatchRecord | null {
  const id = String(pendingId || '').trim();
  if (!id) return null;
  // A cópia recém-finalizada ganha da lista: a lista ainda pode trazer a partida como disponível e sem lances.
  if (stashed && String(stashed.id) === id) return { ...stashed, status: 'encerrado' };
  const found = matches?.find((match) => String(match.id) === id);
  if (found) return found;
  return null;
}
