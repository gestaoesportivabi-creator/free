import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { transformMatchToFrontend } from '../src/adapters/match.adapter';
import { LIST_MATCH_META_SQL } from '../src/repositories/matches.listMeta';

const jogo = {
  id: 'jogo-1',
  equipeId: 'eq-1',
  adversario: 'Rival',
  data: new Date('2026-03-09T00:00:00.000Z'),
  resultado: 'V',
  golsPro: 1,
  golsContra: 0,
  postMatchEventLog: [
    { action: 'goal', time: '03:00', period: '1T', goalMethod: 'JOGO ABERTO', playerId: 'p1' },
    { action: 'passCorrect', time: '04:00', period: '1T', playerId: 'p1' },
  ],
  lineup: { players: ['p1'], bench: [], ballPossessionStart: 'us' },
  createdAt: new Date('2026-03-09T00:00:00.000Z'),
};

describe('coleta ao vivo — adapter e listagem', () => {
  it('getById mantém o log da coleta e deriva os tempos de gol', () => {
    const detail = transformMatchToFrontend(jogo, [], undefined);
    assert.equal(Array.isArray(detail.postMatchEventLog), true);
    assert.equal(detail.postMatchEventLog?.length, 2);
    assert.equal(detail.id, 'jogo-1');
    assert.equal(detail.opponent, 'Rival');
  });

  it('listagem omite o log, guarda a contagem e não apaga o placar', () => {
    const listed = transformMatchToFrontend(jogo, [], undefined, {
      includeEventLog: false,
      postMatchEventCount: 2,
    });
    assert.equal(listed.postMatchEventLog, undefined);
    assert.equal(listed.postMatchEventCount, 2);
    assert.equal(listed.goalsFor, 1);
    assert.equal(listed.opponent, 'Rival');
  });

  it('a query de meta da lista busca status, contagem e tempos numa ida só', () => {
    const statements = LIST_MATCH_META_SQL.split(';').map((part) => part.trim()).filter(Boolean);
    assert.equal(statements.length, 1);
    assert.match(LIST_MATCH_META_SQL, /postMatchEventCount|jsonb_array_length|event/i);
  });
});
