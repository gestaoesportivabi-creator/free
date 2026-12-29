import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  matchCreateSchema,
  matchDetailSchema,
  matchWriteSchema,
  postMatchEventLogSchema,
} from '../src/contracts/matchContract';
import { asEventLogList, resolveMatchStatus } from '../src/contracts/matchLifecycle';
import { transformMatchToFrontend } from '../src/adapters/match.adapter';

describe('contrato da partida', () => {
  test('criar exige adversário e aceita status antigo ou novo', () => {
    assert.equal(matchCreateSchema.safeParse({ opponent: 'Rival', date: '2026-12-29' }).success, true);
    assert.equal(matchCreateSchema.safeParse({ adversario: 'Rival', status: 'disponivel' }).success, true);
    assert.equal(matchCreateSchema.safeParse({ opponent: 'Rival', status: 'AGENDADA' }).success, true);
    assert.equal(matchCreateSchema.safeParse({ date: '2026-12-29' }).success, false);
    assert.equal(matchCreateSchema.safeParse({ opponent: 'Rival', status: 'quebrado' }).success, false);
  });

  test('postMatchEventLog sempre vira lista', () => {
    assert.deepEqual(postMatchEventLogSchema.parse(null), []);
    assert.deepEqual(postMatchEventLogSchema.parse('[{"id":"e1"}]'), [{ id: 'e1' }]);
    assert.deepEqual(asEventLogList({ id: 'nao-e-lista' }), []);
    const parsed = matchWriteSchema.parse({
      status: 'em_andamento',
      postMatchEventLog: '[{"id":"e1","action":"goal"}]',
    });
    assert.equal(Array.isArray(parsed.postMatchEventLog), true);
    assert.equal(parsed.postMatchEventLog?.length, 1);
  });

  test('detalhe exige status canônico e log em lista', () => {
    const ok = matchDetailSchema.safeParse({
      id: 'jogo-1',
      opponent: 'Rival',
      date: '2026-12-29',
      status: 'AGENDADA',
      postMatchEventLog: [],
    });
    assert.equal(ok.success, true);
    const missingLog = matchDetailSchema.safeParse({
      id: 'jogo-1',
      opponent: 'Rival',
      date: '2026-12-29',
      status: 'AGENDADA',
    });
    assert.equal(missingLog.success, false);
  });

  test('adapter de detalhe nunca devolve log nulo ou texto', () => {
    const fromNull = transformMatchToFrontend(
      {
        id: 'jogo-1',
        equipeId: 'eq-1',
        adversario: 'Rival',
        data: '2026-12-29',
        golsPro: 0,
        golsContra: 0,
        postMatchEventLog: null,
        status: 'em_andamento',
        createdAt: '2026-12-29T12:00:00.000Z',
      },
      []
    );
    assert.deepEqual(fromNull.postMatchEventLog, []);
    assert.equal(fromNull.status, 'AGENDADA');

    const fromString = transformMatchToFrontend(
      {
        id: 'jogo-2',
        equipeId: 'eq-1',
        adversario: 'Rival',
        data: '2026-12-29',
        golsPro: 0,
        golsContra: 0,
        postMatchEventLog: '[{"id":"e1","action":"passCorrect"}]',
        status: 'em_andamento',
        createdAt: '2026-12-29T12:00:00.000Z',
      },
      []
    );
    assert.equal(Array.isArray(fromString.postMatchEventLog), true);
    assert.equal(fromString.postMatchEventLog?.length, 1);
  });

  test('partida que nunca começou não fica em andamento', () => {
    assert.equal(
      resolveMatchStatus({
        status: 'em_andamento',
        postMatchEventLog: [],
        lineup: { clockSnapshot: { state: 'PRE_JOGO' } },
      }),
      'AGENDADA'
    );
  });
});
