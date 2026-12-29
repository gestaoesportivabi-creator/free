import { describe, expect, it } from 'vitest';
import type { ChampionshipMatch, MatchRecord } from '../types';
import { selectDashboardNextMatch } from './dashboardNextMatch';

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
    date: '2026-12-29',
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
    status: 'disponivel',
    kickoffTime: '18:00',
    lineup: { players: [], bench: [], ballPossessionStart: 'us', clockSnapshot: { state: 'PRE_JOGO' } },
    ...partial,
  } as MatchRecord;
}

describe('próximo jogo do painel', () => {
  const beforeKickoff = new Date(2026, 11, 29, 17, 10);
  const afterKickoff = new Date(2026, 11, 29, 18, 10);

  it('pré-jogo vinculado já fica no passado do calendário e o painel mostra a partida nova', () => {
    const h2 = agenda({
      id: 'agenda-h2',
      opponent: 'Rival QA H2 29-12',
      jogoId: 'jogo-h2',
      createdAt: '2026-12-29T15:00:00.000Z',
    });
    const newer = agenda({
      id: 'agenda-i',
      opponent: 'Rival QA I 29-12',
      createdAt: '2026-12-29T16:40:00.000Z',
    });
    const next = selectDashboardNextMatch(
      [h2, newer],
      [saved({ id: 'jogo-h2', opponent: 'Rival QA H2 29-12', createdAt: '2026-12-29T15:05:00.000Z' })],
      beforeKickoff
    );
    expect(next?.opponent).toBe('Rival QA I 29-12');
  });

  it('pré-jogo cujo horário já passou não vira o próximo jogo', () => {
    const stale = agenda({
      id: 'agenda-h2',
      opponent: 'Rival QA H2 29-12',
      createdAt: '2026-12-29T15:00:00.000Z',
    });
    const later = agenda({
      id: 'agenda-i',
      opponent: 'Rival QA I 29-12',
      time: '21:00',
      createdAt: '2026-12-29T16:40:00.000Z',
    });
    const next = selectDashboardNextMatch([stale, later], [], afterKickoff);
    expect(next?.opponent).toBe('Rival QA I 29-12');
  });

  it('no mesmo horário futuro, fica a partida criada por último', () => {
    const older = agenda({
      id: 'agenda-h2',
      opponent: 'Rival QA H2 29-12',
      createdAt: '2026-12-29T15:00:00.000Z',
    });
    const newer = agenda({
      id: 'agenda-i',
      opponent: 'Rival QA I 29-12',
      createdAt: '2026-12-29T16:40:00.000Z',
    });
    const next = selectDashboardNextMatch([older, newer], [], beforeKickoff);
    expect(next?.opponent).toBe('Rival QA I 29-12');
  });

  it('partida em andamento continua sendo o próximo jogo', () => {
    const live = agenda({
      id: 'agenda-live',
      opponent: 'Rival Intervalo',
      time: '16:00',
      jogoId: 'jogo-live',
      createdAt: '2026-12-29T14:00:00.000Z',
    });
    const later = agenda({
      id: 'agenda-i',
      opponent: 'Rival QA I 29-12',
      time: '21:00',
      createdAt: '2026-12-29T16:40:00.000Z',
    });
    const next = selectDashboardNextMatch(
      [live, later],
      [saved({
        id: 'jogo-live',
        opponent: 'Rival Intervalo',
        status: 'em_andamento',
        kickoffTime: '16:00',
        postMatchEventCount: 1,
        lineup: { players: [], bench: [], ballPossessionStart: 'us', clockSnapshot: { state: 'PAUSADO' } },
      })],
      afterKickoff
    );
    expect(next?.opponent).toBe('Rival Intervalo');
    expect(next?.id).toBe('agenda-live');
  });

  it('partida passada que nunca começou fica de fora, e a futura mais próxima entra', () => {
    const stale = agenda({
      id: 'agenda-pre',
      opponent: 'Rival QA Pre 14-12',
      date: '2026-12-15',
      time: '20:00',
      createdAt: '2026-12-14T12:00:00.000Z',
    });
    const nextGame = agenda({
      id: 'agenda-j',
      opponent: 'Rival QA J 29-12',
      date: '2026-12-29',
      time: '21:00',
      createdAt: '2026-12-29T17:40:00.000Z',
    });
    const later = agenda({
      id: 'agenda-i',
      opponent: 'Rival QA I 29-12',
      date: '2026-12-29',
      time: '23:40',
      createdAt: '2026-12-29T16:40:00.000Z',
    });
    const now = new Date(2026, 11, 29, 17, 50);
    const next = selectDashboardNextMatch([stale, later, nextGame], [], now);
    expect(next?.opponent).toBe('Rival QA J 29-12');
    expect(next?.id).toBe('agenda-j');
  });

  it('partida vencida marcada em andamento, sem lances, não passa na frente da futura', () => {
    const stale = agenda({
      id: 'agenda-pre',
      opponent: 'Rival QA Pre 14-12',
      date: '2026-12-15',
      time: '20:00',
      jogoId: 'jogo-pre',
      createdAt: '2026-12-14T12:00:00.000Z',
    });
    const future = agenda({
      id: 'agenda-k',
      opponent: 'Rival QA K 29-12',
      date: '2026-12-29',
      time: '22:00',
      createdAt: '2026-12-29T18:00:00.000Z',
    });
    const now = new Date(2026, 11, 29, 18, 26);
    const next = selectDashboardNextMatch(
      [stale, future],
      [saved({
        id: 'jogo-pre',
        opponent: 'Rival QA Pre 14-12',
        date: '2026-12-15',
        status: 'em_andamento',
        kickoffTime: '20:00',
        postMatchEventCount: 0,
        postMatchEventLog: [],
        lineup: { players: [], bench: [], ballPossessionStart: 'us', clockSnapshot: { state: 'PAUSADO', isRunning: false } },
      })],
      now
    );
    expect(next?.opponent).toBe('Rival QA K 29-12');
    expect(next?.id).toBe('agenda-k');
  });

  it('sem partida futura nem em andamento, não escolhe jogo', () => {
    const stale = agenda({
      id: 'agenda-pre',
      opponent: 'Rival QA Pre 14-12',
      date: '2026-12-15',
      time: '20:00',
    });
    const next = selectDashboardNextMatch([stale], [], new Date(2026, 11, 29, 17, 50));
    expect(next).toBeNull();
  });

  it('coleta em andamento sem card na agenda não usa o id do jogo como agenda', () => {
    const next = selectDashboardNextMatch(
      [],
      [saved({
        id: 'jogo-live',
        opponent: 'Rival Intervalo',
        status: 'em_andamento',
        postMatchEventCount: 1,
        lineup: { players: [], bench: [], ballPossessionStart: 'us', clockSnapshot: { state: 'PAUSADO' } },
      })],
      afterKickoff
    );
    expect(next?.opponent).toBe('Rival Intervalo');
    expect(next?.id).toBe('');
  });
});
