import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { inferStatusFromData, statusForStorage, statusToPersist } from '../src/services/matchStatus';
import { MatchRecord } from '../src/types/frontend';

function match(partial: Partial<MatchRecord> = {}): MatchRecord {
  return {
    id: 'jogo-1',
    opponent: 'Rival',
    date: '2026-10-25',
    result: 'E',
    goalsFor: 0,
    goalsAgainst: 0,
    playerStats: { p1: { goals: 0, assists: 0, passesCorrect: 98, passesWrong: 0, shotsOnTarget: 0, shotsOffTarget: 0, tacklesWithBall: 0, tacklesWithoutBall: 0, tacklesCounterAttack: 0, transitionErrors: 0 } },
    teamStats: {
      goals: 0,
      assists: 0,
      passesCorrect: 98,
      passesWrong: 0,
      shotsOnTarget: 0,
      shotsOffTarget: 0,
      tacklesWithBall: 0,
      tacklesWithoutBall: 0,
      tacklesCounterAttack: 0,
      transitionErrors: 0,
    },
    ...partial,
  };
}

function emptyMatch(): MatchRecord {
  return match({
    playerStats: {},
    teamStats: {
      goals: 0,
      goalsConceded: 0,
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
  });
}

const events = [{ id: 'e1' }];
const clockEnded = {
  players: ['a'],
  clockSnapshot: { state: 'ENCERRADO', currentTimeSeconds: 93, period: '2T' },
};

describe('status da partida depois de finalizar', () => {
  test('encerrado explícito permanece FINALIZADA mesmo no segundo tempo', () => {
    assert.equal(
      inferStatusFromData('encerrado', match(), {
        collectionPhase: 2,
        postMatchEventCount: 112,
        lineup: clockEnded,
      }),
      'FINALIZADA'
    );
  });

  test('sem status gravado, relógio ENCERRADO e fita não viram em andamento', () => {
    assert.equal(
      inferStatusFromData(undefined, match({ playerStats: {}, teamStats: { ...match().teamStats, passesCorrect: 0 } }), {
        collectionPhase: 2,
        postMatchEventLog: events,
        lineup: clockEnded,
      }),
      'ENCERRADA'
    );
  });

  test('coleta ainda no segundo tempo, sem encerrar o relógio, continua em andamento', () => {
    assert.equal(
      inferStatusFromData(undefined, match({ playerStats: {}, teamStats: { ...match().teamStats, passesCorrect: 0 } }), {
        collectionPhase: 2,
        postMatchEventCount: 4,
        lineup: { clockSnapshot: { state: 'PAUSADO' } },
      }),
      'EM_ANDAMENTO'
    );
  });

  test('disponivel gravado com relógio encerrado e fita vira FINALIZADA na leitura', () => {
    assert.equal(
      inferStatusFromData('disponivel', match({ goalsFor: 3 }), {
        collectionPhase: 2,
        postMatchEventCount: 21,
        lineup: clockEnded,
      }),
      'FINALIZADA'
    );
  });

  test('disponivel com coleta encerrada persiste FINALIZADA; em_andamento vira ENCERRADA', () => {
    assert.equal(
      statusToPersist('disponivel', 'disponivel', { clockState: 'ENCERRADO', eventCount: 21 }),
      'FINALIZADA'
    );
    assert.equal(
      statusToPersist('disponivel', 'em_andamento', { clockState: 'ENCERRADO', eventCount: 21 }),
      'ENCERRADA'
    );
  });

  test('autosave em_andamento não rebaixa uma partida já finalizada', () => {
    assert.equal(statusToPersist('encerrado', 'em_andamento'), 'FINALIZADA');
    assert.equal(statusToPersist('encerrado', 'disponivel'), 'FINALIZADA');
    assert.equal(statusToPersist('em_andamento', 'encerrado'), 'FINALIZADA');
    assert.equal(statusToPersist('em_andamento', 'em_andamento'), 'EM_ANDAMENTO');
    assert.equal(statusToPersist(undefined, 'nao_executado'), 'CANCELADA');
    assert.equal(statusToPersist('disponivel', 'valor-invalido'), undefined);
  });

  test('gravação na coluna antiga continua nos quatro valores atuais', () => {
    assert.equal(statusForStorage('AGENDADA'), 'disponivel');
    assert.equal(statusForStorage('EM_ANDAMENTO'), 'em_andamento');
    assert.equal(statusForStorage('INTERVALO'), 'em_andamento');
    assert.equal(statusForStorage('ENCERRADA'), 'em_andamento');
    assert.equal(statusForStorage('FINALIZADA'), 'encerrado');
    assert.equal(statusForStorage('CANCELADA'), 'nao_executado');
  });
});

describe('partida sem coleta não é incompleta', () => {
  test('em_andamento sem fita, sem relógio e sem estatística volta a AGENDADA', () => {
    assert.equal(inferStatusFromData('em_andamento', emptyMatch()), 'AGENDADA');
    assert.equal(
      inferStatusFromData('em_andamento', emptyMatch(), {
        collectionPhase: 2,
        lineup: { players: ['p1'], clockSnapshot: { state: 'PRE_JOGO' } },
      }),
      'AGENDADA'
    );
  });

  test('coleta real continua em andamento e finalizada não regride', () => {
    assert.equal(
      inferStatusFromData('em_andamento', emptyMatch(), { postMatchEventCount: 3 }),
      'EM_ANDAMENTO'
    );
    assert.equal(
      inferStatusFromData('em_andamento', emptyMatch(), {
        lineup: { clockSnapshot: { state: 'PAUSADO', currentTimeSeconds: 120 } },
      }),
      'EM_ANDAMENTO'
    );
    assert.equal(inferStatusFromData('em_andamento', match()), 'EM_ANDAMENTO');
    assert.equal(inferStatusFromData('encerrado', emptyMatch()), 'FINALIZADA');
    assert.equal(statusToPersist('encerrado', 'em_andamento'), 'FINALIZADA');
    assert.equal(statusToPersist('encerrado', 'disponivel'), 'FINALIZADA');
  });
});
