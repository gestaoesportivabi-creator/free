const FALLBACK_TEAM_NAME = 'Nossa equipe';
const SETTINGS_KEY = 'scout21_settings_current_team';

export type NamedTeam = {
  nome?: string | null;
};

export function readStoredTeamDisplayName(): string {
  if (typeof localStorage === 'undefined') return '';
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { teamName?: unknown };
    return typeof parsed.teamName === 'string' ? parsed.teamName.trim() : '';
  } catch {
    return '';
  }
}

/** Nome real do time. "Nossa equipe" só entra quando não há nome gravado. */
export function resolveLiveTeamName(
  teams: readonly NamedTeam[] | null | undefined,
  storedName: string = readStoredTeamDisplayName(),
): string {
  for (const team of teams ?? []) {
    const name = typeof team.nome === 'string' ? team.nome.trim() : '';
    if (name) return name;
  }
  const stored = storedName.trim();
  if (stored) return stored;
  return FALLBACK_TEAM_NAME;
}

export function teamsNeedNameLookup(teams: readonly NamedTeam[] | null | undefined): boolean {
  return resolveLiveTeamName(teams, '') === FALLBACK_TEAM_NAME;
}
