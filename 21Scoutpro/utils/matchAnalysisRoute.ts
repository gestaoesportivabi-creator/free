/** Rota da análise de uma partida. Recarregar e voltar reabrem a mesma partida. */
export const MATCH_ANALYSIS_PREFIX = '/dashboard/partida/';

export function matchAnalysisPath(matchId: string): string {
  const id = String(matchId || '').trim();
  if (!id) return '/dashboard';
  return `${MATCH_ANALYSIS_PREFIX}${encodeURIComponent(id)}`;
}

export function matchIdFromAnalysisPath(pathname: string): string | null {
  const path = String(pathname || '').replace(/\/$/, '') || '/';
  const match = path.match(/^\/dashboard\/partida\/([^/]+)$/);
  if (!match) return null;
  try {
    const id = decodeURIComponent(match[1]).trim();
    return id || null;
  } catch {
    return null;
  }
}

export function isMatchAnalysisPath(pathname: string): boolean {
  return matchIdFromAnalysisPath(pathname) != null;
}
