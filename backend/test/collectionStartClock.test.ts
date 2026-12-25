import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { mergeLineupPreservingClockSnapshot, normalizePersistedClockSnapshot } from '../src/services/matchLineupClock';
import { inferStatusFromData, statusToPersist } from '../src/services/matchStatus';
import { isLineupOnlyWrite, resolveLineupOnlyUpdate } from '../src/services/lineupOnlyUpdate';
import type { MatchRecord } from '../src/types/frontend';

function emptyMatch(): MatchRecord {
  return {
    id: 'jogo-1',
    opponent: 'Rival',
    date: '2026-12-14',
    result: 'E',
    goalsFor: 0,
    goalsAgainst: 0,
    playerStats: {},
    teamStats: {
      goals: 0,
      assists: 0,
      passesCorrect: 0,
      passesWrong: 0,
      shotsOnTarget: 0,
      shotsOffTarget: 0,
      tacklesWithBall: 0,
      tacklesWithoutBall: 0,
      tacklesCounterAttack: 0,
      transitionErrors: 0,
    },
  };
}

describe('início da coleta no backend', () => {
  test('PRE_JOGO ainda não conta como relógio iniciado', () => {
    assert.equal(
      inferStatusFromData('disponivel', emptyMatch(), {
        collectionPhase: 0,
        lineup: { players: ['gk', '3', '4', '5', '6'], clockSnapshot: { state: 'PRE_JOGO' } },
      }),
      'disponivel'
    );
    assert.equal(
      inferStatusFromData('em_andamento', emptyMatch(), {
        lineup: { players: ['gk'], clockSnapshot: { state: 'PRE_JOGO' } },
      }),
      'disponivel'
    );
  });

  test('apito com relógio PAUSADO ou PRIMEIRO_TEMPO marca a coleta em andamento', () => {
    assert.equal(
      inferStatusFromData('em_andamento', emptyMatch(), {
        lineup: { clockSnapshot: { state: 'PRIMEIRO_TEMPO', currentTimeSeconds: 0 } },
      }),
      'em_andamento'
    );
    assert.equal(
      inferStatusFromData(undefined, emptyMatch(), {
        collectionPhase: 1,
        lineup: { clockSnapshot: { state: 'PAUSADO', currentTimeSeconds: 12 } },
      }),
      'em_andamento'
    );
  });

  test('PUT só de escalação não inventa placar e o snapshot PRE_JOGO permanece legível', () => {
    assert.equal(isLineupOnlyWrite({ lineupOnly: true }), true);
    assert.equal(isLineupOnlyWrite({}), false);
    const resolved = resolveLineupOnlyUpdate(
      { resultado: null, golsPro: null, golsContra: null },
      { lineupOnly: true, result: 'E', goalsFor: 0, goalsAgainst: 0 }
    );
    assert.equal(resolved.lineupOnly, true);
    assert.equal(resolved.applyTeamStats, false);
    assert.equal(resolved.applyPlayerStats, false);

    const snapshot = normalizePersistedClockSnapshot({
      currentTimeSeconds: 0,
      period: '1T',
      state: 'PRE_JOGO',
      isRunning: false,
      firstHalfLocked: false,
    });
    assert.deepEqual(snapshot, {
      currentTimeSeconds: 0,
      period: '1T',
      state: 'PRE_JOGO',
      isRunning: false,
      firstHalfLocked: false,
    });
  });

  test('save posterior sem snapshot novo não apaga o relógio do início', () => {
    const started = {
      players: ['gk', '3', '4', '5', '6'],
      bench: ['7'],
      ballPossessionStart: 'us',
      clockSnapshot: {
        currentTimeSeconds: 0,
        period: '1T',
        state: 'PRIMEIRO_TEMPO',
        isRunning: true,
        firstHalfLocked: false,
      },
    };
    const merged = mergeLineupPreservingClockSnapshot(started, {
      players: ['gk', '3', '4', '5', '6'],
      bench: ['7'],
      ballPossessionStart: 'us',
    }) as { clockSnapshot?: { state: string; currentTimeSeconds: number } };
    assert.equal(merged.clockSnapshot?.state, 'PRIMEIRO_TEMPO');
    assert.equal(merged.clockSnapshot?.currentTimeSeconds, 0);
  });

  test('encerrar a coleta com fita persiste encerrado', () => {
    assert.equal(
      statusToPersist('em_andamento', 'encerrado', { clockState: 'ENCERRADO', eventCount: 18 }),
      'encerrado'
    );
    assert.equal(
      inferStatusFromData(undefined, emptyMatch(), {
        collectionPhase: 2,
        postMatchEventCount: 18,
        lineup: { clockSnapshot: { state: 'ENCERRADO', currentTimeSeconds: 1100, period: '2T' } },
      }),
      'encerrado'
    );
  });
});
