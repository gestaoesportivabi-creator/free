import { describe, expect, it } from 'vitest';
import type { ChampionshipMatch, MatchRecord } from '../types';
import { calendarBadgeForSavedMatch } from './calendarListStatus';
import { selectDashboardNextMatch } from './dashboardNextMatch';
import { matchResultLabel } from './matchResultLabel';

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

/** Corpo que a lista devolve para a partida de 15/12 marcada em andamento, sem lance e sem cronômetro. */
const partidaVencidaSemColeta = {
  id: 'jogo-pre-15-12',
  opponent: 'Rival QA Pre 15-12',
  date: '2026-12-15',
  result: 'E',
  goalsFor: 0,
  goalsAgainst: 0,
  playerStats: {},
  teamStats: zeroStats,
  status: 'em_andamento',
  kickoffTime: '20:00',
  postMatchEventCount: 0,
  postMatchEventLog: [],
  lineup: { players: [], bench: [], ballPossessionStart: 'us' },
  createdAt: '2026-12-14T12:00:00.000Z',
} as MatchRecord;

const agendaVencida: ChampionshipMatch = {
  id: 'agenda-pre-15-12',
  date: '2026-12-15',
  time: '20:00',
  team: 'QA',
  opponent: 'Rival QA Pre 15-12',
  competition: 'Amistoso',
  jogoId: 'jogo-pre-15-12',
  createdAt: '2026-12-14T12:00:00.000Z',
};

const agendaFutura: ChampionshipMatch = {
  id: 'agenda-hoje-22',
  date: '2026-12-29',
  time: '22:00',
  team: 'QA',
  opponent: 'Rival QA Hoje 22-00',
  competition: 'Amistoso',
  createdAt: '2026-12-29T12:00:00.000Z',
};

describe('contrato do próximo jogo', () => {
  const agora = new Date(2026, 11, 29, 18, 42);

  it('partida de 15/12 em andamento, sem lance e sem cronômetro, não segura o cartão', () => {
    expect(calendarBadgeForSavedMatch(partidaVencidaSemColeta)).toBe('disponivel');
    expect(matchResultLabel(partidaVencidaSemColeta.status, partidaVencidaSemColeta.result, partidaVencidaSemColeta)).toBe('Disponível');

    const next = selectDashboardNextMatch([agendaVencida, agendaFutura], [partidaVencidaSemColeta], agora);
    expect(next?.opponent).toBe('Rival QA Hoje 22-00');
    expect(next?.id).toBe('agenda-hoje-22');
    expect(next?.date).toBe('2026-12-29');
    expect(next?.time).toBe('22:00');
  });
});
