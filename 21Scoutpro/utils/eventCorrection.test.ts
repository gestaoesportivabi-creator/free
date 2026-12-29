import { describe, expect, it } from 'vitest';
import { appendEventCorrection, readEventCorrections } from './eventCorrection';

describe('correção do lance', () => {
  it('guarda o antes e o depois no próprio lance', () => {
    const corrected = appendEventCorrection(
      { id: 'e1', type: 'shot', playerId: 'p2', time: 70 },
      { type: 'shot', playerId: 'p2', time: 70, shotOriginZone: 'AREA_ADV' },
      { type: 'goal', playerId: 'p5', playerName: 'QA Atleta 5', time: 80, shotOriginZone: 'AREA_ADV' },
      '2026-12-29T22:00:00.000Z',
    );
    expect(corrected.corrections).toHaveLength(1);
    expect(corrected.corrections?.[0].before.playerId).toBe('p2');
    expect(corrected.corrections?.[0].after.type).toBe('goal');
    expect(readEventCorrections(corrected.corrections)).toHaveLength(1);
  });
});
