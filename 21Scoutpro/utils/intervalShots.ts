/** Chute do intervalo. Gol é outro lance e não entra nesta conta. */
export interface IntervalShotEvent {
  type?: string;
  period?: string;
  result?: string;
}

export function isIntervalShot(event: IntervalShotEvent): boolean {
  return event.period === '1T' && event.type === 'shot';
}

export function countFirstHalfShots(events: readonly IntervalShotEvent[]): {
  shots: number;
  shotsInside: number;
  shotsOutside: number;
  shotsPost: number;
} {
  const shots = events.filter(isIntervalShot);
  return {
    shots: shots.length,
    shotsInside: shots.filter((event) => event.result === 'inside').length,
    shotsOutside: shots.filter((event) => event.result === 'outside').length,
    shotsPost: shots.filter((event) => event.result === 'post').length,
  };
}
