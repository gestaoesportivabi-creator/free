/** Partida encerrada nesta sessão. O Voltar não pode reabrir a preparação. */
const FINALIZED_IDS_KEY = 'scout21_finalized_match_ids';
const RETURN_LIST_KEY = 'scout21_return_game_list';

function readIds(): string[] {
  try {
    const raw = sessionStorage.getItem(FINALIZED_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((id) => String(id)) : [];
  } catch {
    return [];
  }
}

export function rememberFinalizedMatch(matchId: string): void {
  const id = String(matchId || '').trim();
  if (!id) return;
  try {
    const next = Array.from(new Set([...readIds(), id]));
    sessionStorage.setItem(FINALIZED_IDS_KEY, JSON.stringify(next));
    sessionStorage.setItem(RETURN_LIST_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function isRememberedFinalizedMatch(matchId: string | null | undefined): boolean {
  const id = String(matchId || '').trim();
  if (!id) return false;
  return readIds().includes(id);
}

export function markReturnToGameList(): void {
  try {
    sessionStorage.setItem(RETURN_LIST_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function peekReturnToGameList(): boolean {
  try {
    return sessionStorage.getItem(RETURN_LIST_KEY) === '1';
  } catch {
    return false;
  }
}

export function consumeReturnToGameList(): boolean {
  const pending = peekReturnToGameList();
  try {
    sessionStorage.removeItem(RETURN_LIST_KEY);
  } catch {
    /* ignore */
  }
  return pending;
}

/** Partida finalizada não oferece iniciar o scout de novo. */
export function canStartScoutAgain(
  match: { id?: string | null; status?: string | null } | null | undefined,
): boolean {
  if (!match) return false;
  if (match.status === 'encerrado') return false;
  if (isRememberedFinalizedMatch(match.id)) return false;
  return true;
}
