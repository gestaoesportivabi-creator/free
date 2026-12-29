import { describe, expect, it } from 'vitest';
import type { ChampionshipMatch, MatchRecord } from '../types';
import { resolveMatchBoard } from './matchBoard';
import { resolveMatchStatus } from '../contracts/matchLifecycle';

const zeroStats = {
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
};

function agenda(partial: Partial<ChampionshipMatch> & Pick<ChampionshipMatch, 'id' | 'opponent'>): ChampionshipMatch {
  return {
    date: '2026-12-30',
    time: '18:00',
    team: 'QA',
    competition: 'Amistoso',
    ...partial,
  };
}

function saved(partial: Partial<MatchRecord> & Pick<MatchRecord, 'id' | 'opponent'>): MatchRecord {
  return {
    date: '2026-12-29',
    result: 'E',
    goalsFor: 0,
    goalsAgainst: 0,
    playerStats: {},
    teamStats: zeroStats,
    status: 'AGENDADA',
    postMatchEventLog: [],
    lineup: { players: [], bench: [], ballPossessionStart: 'us', clockSnapshot: { state: 'PRE_JOGO' } },
    ...partial,
  } as MatchRecord;
}

describe('quadro único de próximo jogo, calendário e dados do jogo', () => {
  const now = new Date(2026, 11, 29, 12, 0);

  it('partida que nunca começou fica disponível, não incompleta', () => {
    const board = resolveMatchBoard(
      [agenda({ id: 'ag-1', opponent: 'Rival', date: '2026-12-29', jogoId: 'j-1' })],
      [saved({ id: 'j-1', opponent: 'Rival', status: 'em_andamento' })],
      now
    );
    expect(resolveMatchStatus({ status: 'em_andamento', postMatchEventLog: [] })).toBe('AGENDADA');
    expect(board.badgeForSaved(saved({ id: 'j-1', opponent: 'Rival', status: 'em_andamento' }))).toBe('disponivel');
    expect(board.badgeForScheduled(saved({ id: 'j-1', opponent: 'Rival', status: 'EM_ANDAMENTO' }))).toBe('disponivel');
  });

  it('próximo jogo, selo do calendário e dados do jogo saem da mesma função', () => {
    const liveAgenda = agenda({
      id: 'ag-live',
      opponent: 'Hoje',
      date: '2026-12-29',
      time: '16:00',
      jogoId: 'j-live',
    });
    const future = agenda({ id: 'ag-2', opponent: 'Amanhã', date: '2026-12-30' });
    const live = saved({
      id: 'j-live',
      opponent: 'Hoje',
      date: '2026-12-29',
      status: 'EM_ANDAMENTO',
      kickoffTime: '16:00',
      postMatchEventCount: 3,
      postMatchEventLog: [{ id: 'e1' }, { id: 'e2' }, { id: 'e3' }] as MatchRecord['postMatchEventLog'],
      lineup: {
        players: ['p1'],
        bench: [],
        ballPossessionStart: 'us',
        clockSnapshot: { state: 'PRIMEIRO_TEMPO', isRunning: true },
      },
    });
    const board = resolveMatchBoard([liveAgenda, future], [live], new Date(2026, 11, 29, 18, 10));
    expect(board.badgeForSaved(live)).toBe('incompleto');
    expect(board.badgeForScheduled(live)).toBe('incompleto');
    expect(board.nextMatch?.opponent).toBe('Hoje');
  });
});
