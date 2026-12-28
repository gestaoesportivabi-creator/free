/** Atletas que a preparação pode marcar: goleiro e linha, sem lesão ativa e sem suspensão. */

export type PrepAthlete = {
  id: string | number;
};

export function availablePrepAthleteIds<T extends PrepAthlete>(
  players: readonly T[] | null | undefined,
  options: {
    suspendedIds: ReadonlySet<string>;
    isInjured: (player: T) => boolean;
  },
): string[] {
  const ids: string[] = [];
  for (const player of players ?? []) {
    const id = String(player.id).trim();
    if (!id) continue;
    if (options.isInjured(player)) continue;
    if (options.suspendedIds.has(player.id as string) || options.suspendedIds.has(id)) continue;
    ids.push(id);
  }
  return ids;
}

/** Marca todos os disponíveis, sem apagar quem já estava selecionado. */
export function selectAllAvailablePrepAthletes<T extends PrepAthlete>(
  players: readonly T[] | null | undefined,
  current: ReadonlySet<string>,
  options: {
    suspendedIds: ReadonlySet<string>;
    isInjured: (player: T) => boolean;
  },
): Set<string> {
  const next = new Set(current);
  for (const id of availablePrepAthleteIds(players, options)) next.add(id);
  return next;
}
