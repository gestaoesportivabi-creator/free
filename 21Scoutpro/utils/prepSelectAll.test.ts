import { describe, expect, it } from 'vitest';
import { availablePrepAthleteIds, selectAllAvailablePrepAthletes } from './prepSelectAll';

const players = [
  { id: 'gk', position: 'Goleiro' },
  { id: 'linha-1', position: 'Fixo' },
  { id: 'linha-2', position: 'Ala' },
  { id: 'lesionado', position: 'Ala' },
  { id: 'suspenso', position: 'Pivô' },
];

describe('selecionar todos na preparação', () => {
  it('marca goleiros e atletas de linha disponíveis, mesmo com o filtro em goleiros', () => {
    const injured = new Set(['lesionado']);
    const suspended = new Set(['suspenso']);
    const ids = availablePrepAthleteIds(players, {
      suspendedIds: suspended,
      isInjured: (player) => injured.has(player.id),
    });
    expect(ids).toEqual(['gk', 'linha-1', 'linha-2']);

    const selected = selectAllAvailablePrepAthletes(players, new Set(['gk']), {
      suspendedIds: suspended,
      isInjured: (player) => injured.has(player.id),
    });
    expect([...selected].sort()).toEqual(['gk', 'linha-1', 'linha-2']);
  });
});
