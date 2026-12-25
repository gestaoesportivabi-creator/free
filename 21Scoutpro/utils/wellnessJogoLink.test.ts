import { describe, expect, it } from 'vitest';
import { resolveWellnessJogoId, savedJogoIdFromBulk } from './wellnessJogoLink';

describe('vínculo da PSE com o jogo coletado', () => {
  const agenda = {
    id: 'agenda-14',
    date: '2026-12-14',
    opponent: 'Rival',
    time: '19:00',
    jogoId: null as string | null,
  };

  it('usa o jogo vinculado e nunca o id da agenda', () => {
    expect(
      resolveWellnessJogoId(
        { ...agenda, jogoId: 'jogo-23' },
        [{ id: 'jogo-23', date: '2026-12-14', opponent: 'Outro nome' }]
      )
    ).toBe('jogo-23');
  });

  it('acha a coleta do mesmo dia quando a agenda ainda não gravou jogoId', () => {
    expect(
      resolveWellnessJogoId(agenda, [
        {
          id: 'jogo-andamento',
          date: '2026-12-14',
          opponent: 'Rival',
          status: 'em_andamento',
          postMatchEventCount: 23,
        },
      ])
    ).toBe('jogo-andamento');
  });

  it('não escolhe entre dois jogos no mesmo dia sem horário para separar', () => {
    expect(
      resolveWellnessJogoId(
        { ...agenda, time: '' },
        [
          { id: 'jogo-a', date: '2026-12-14', opponent: 'Rival' },
          { id: 'jogo-b', date: '2026-12-14', opponent: 'Rival' },
        ]
      )
    ).toBe('');
  });

  it('lê o jogoId devolvido pelo bulk', () => {
    expect(savedJogoIdFromBulk([{ id: 'pse-1', jogoId: 'jogo-23' }])).toBe('jogo-23');
    expect(savedJogoIdFromBulk(null)).toBe('');
  });
});
