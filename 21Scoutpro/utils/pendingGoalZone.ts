import type { ShotOriginZone } from './shotCourtZones';

/**
 * A zona do gol fica a que estava marcada quando o técnico tocou em Gol.
 * Enquanto o fluxo do gol está aberto, outro toque na quadra não troca essa zona.
 */
export function zoneFrozenForGoal(goalStep: string | null): boolean {
  return goalStep != null;
}

export function shotOriginZoneForGoal(
  frozenZone: ShotOriginZone | null,
  currentZone: ShotOriginZone | null,
  goalStep: string | null
): ShotOriginZone | null {
  // A zona marcada no toque em Gol ganha. Se esse fluxo não congelou a zona,
  // a região ainda selecionada na quadra entra no gol. Sem região, o gol segue sem zona.
  if (zoneFrozenForGoal(goalStep)) return frozenZone ?? currentZone;
  return currentZone ?? frozenZone;
}
