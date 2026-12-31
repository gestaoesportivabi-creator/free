import { describe, expect, it } from 'vitest';
import { courtLineupReady } from '../components/PrepStartingLineup';
import type { Player } from '../types';

const player = (id: string, position: string): Player => ({
  id,
  name: id,
  position,
  jerseyNumber: 1,
} as Player);

describe('escalação da preparação', () => {
  it('pede 1 goleiro e 4 de linha entre os relacionados', () => {
    const related = [
      player('gk', 'Goleiro'),
      player('a', 'Fixo'),
      player('b', 'Ala'),
      player('c', 'Ala'),
      player('d', 'Pivô'),
    ];
    expect(courtLineupReady(['gk', 'a', 'b', 'c', 'd'], related)).toBe(true);
    expect(courtLineupReady(['a', 'b', 'c', 'd', 'gk'], related)).toBe(true);
    expect(courtLineupReady(['a', 'b', 'c', 'd'], related)).toBe(false);
  });
});
