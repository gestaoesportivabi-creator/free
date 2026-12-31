import { describe, expect, it } from 'vitest';
import { shotOriginZoneForGoal, zoneFrozenForGoal } from './pendingGoalZone';

describe('zona do gol pendente', () => {
  it('com assistência aberta, a zona gravada é a do toque em Gol', () => {
    expect(zoneFrozenForGoal('assist')).toBe(true);
    expect(shotOriginZoneForGoal('AREA_ADV', 'LAT_AT_DIR', 'assist')).toBe('AREA_ADV');
  });

  it('sem fluxo de gol, vale a zona atual', () => {
    expect(zoneFrozenForGoal(null)).toBe(false);
    expect(shotOriginZoneForGoal('AREA_ADV', 'CENTRO', null)).toBe('CENTRO');
  });

  it('região selecionada entra no gol mesmo se o fluxo não congelou a zona', () => {
    expect(shotOriginZoneForGoal(null, 'AREA_ADV', 'team')).toBe('AREA_ADV');
    expect(shotOriginZoneForGoal(null, 'AREA_ADV', null)).toBe('AREA_ADV');
  });

  it('sem região selecionada o gol fica sem zona', () => {
    expect(shotOriginZoneForGoal(null, null, null)).toBeNull();
    expect(shotOriginZoneForGoal(null, null, 'author')).toBeNull();
  });
});

