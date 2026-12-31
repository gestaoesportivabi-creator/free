import { describe, expect, it } from 'vitest';
import { cardsFromEvents, playerIsExpelled, possessionFromEvents, undoActionLabel } from './liveCollectionUndo';

describe('desfazer da coleta', () => {
  it('mostra o lance que vai desfazer', () => {
    expect(undoActionLabel({
      type: 'goal',
      playerName: 'João Silva',
      time: 12 * 60 + 4,
    })).toBe("Desfazer: Gol de João 12'");
    expect(undoActionLabel({
      type: 'goal',
      playerName: 'QA Atleta 5',
      time: 3 * 60 + 30,
    })).toBe("Desfazer: Gol de QA Atleta 5 3'");
  });

  it('passe errado e desarme sem bola devolvem a posse ao desfazer', () => {
    const events = [
      { type: 'pass', result: 'wrong' },
      { type: 'tackle', result: 'withBall' },
    ];
    expect(possessionFromEvents('us', events)).toBe('com');
    expect(possessionFromEvents('us', events.slice(0, 1))).toBe('sem');
  });

  it('cartão desfeito sai da conta e a expulsão acompanha', () => {
    const events = [
      { type: 'card', playerId: 'p5', cardType: 'yellow' as const, cardTeam: 'for' as const },
      { type: 'card', playerId: 'p5', cardType: 'red' as const, cardTeam: 'for' as const },
    ];
    expect(playerIsExpelled(cardsFromEvents(events).p5)).toBe(true);
    expect(playerIsExpelled(cardsFromEvents(events.slice(0, 1)).p5)).toBe(false);
  });
});
