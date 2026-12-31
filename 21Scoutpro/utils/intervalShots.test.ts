import { describe, expect, it } from 'vitest';
import { countFirstHalfShots } from './intervalShots';

describe('chutes do intervalo', () => {
  it('não soma gol como chute', () => {
    const count = countFirstHalfShots([
      { type: 'shot', period: '1T', result: 'inside' },
      { type: 'shot', period: '1T', result: 'outside' },
      { type: 'shot', period: '1T', result: 'post' },
      { type: 'goal', period: '1T', result: 'normal' },
      { type: 'goal', period: '1T', result: 'normal' },
      { type: 'shot', period: '2T', result: 'inside' },
    ]);
    expect(count.shots).toBe(3);
    expect(count.shotsInside).toBe(1);
    expect(count.shotsOutside).toBe(1);
    expect(count.shotsPost).toBe(1);
  });
});
