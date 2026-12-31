/** No intervalo e no 2º tempo o ataque passa a ser para baixo. */
export function liveCourtSidesInverted(
  period: '1T' | '2T' | string | null | undefined,
  clockState?: string | null,
): boolean {
  if (clockState === 'INTERVALO') return true;
  return period === '2T';
}
