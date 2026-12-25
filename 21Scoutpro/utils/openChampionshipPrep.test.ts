import { describe, expect, it } from 'vitest';
import { championshipPrepOpenRequest } from './openChampionshipPrep';

describe('Abrir Preparação na tabela de campeonato', () => {
  const agenda = {
    id: 'agenda-14',
    date: '2026-12-14',
    time: '19:00',
    opponent: 'Rival',
    competition: 'Estadual',
    location: 'Mandante',
  };

  it('partida em andamento abre a coleta que tem os eventos, não o input zerado', () => {
    const request = championshipPrepOpenRequest(agenda, [
      {
        id: 'jogo-23',
        date: '2026-12-14',
        opponent: 'Rival',
        time: '19:00',
        status: 'em_andamento',
        postMatchEventCount: 23,
      },
    ]);
    expect(request).toEqual({ matchId: 'jogo-23', agendaMatchId: 'agenda-14' });
    expect(request.matchId).not.toBe(agenda.id);
  });

  it('pré-jogo sem coleta abre a agenda para a preparação', () => {
    expect(
      championshipPrepOpenRequest(
        { ...agenda, id: 'agenda-15', date: '2026-12-15' },
        []
      )
    ).toEqual({ agendaMatchId: 'agenda-15' });
  });

  it('jogoId da agenda tem prioridade sobre o id do card', () => {
    expect(
      championshipPrepOpenRequest(
        { ...agenda, jogoId: 'jogo-pre' },
        [{ id: 'jogo-pre', date: '2026-12-14', opponent: 'Nome diferente', status: 'em_andamento' }]
      )
    ).toEqual({ matchId: 'jogo-pre', agendaMatchId: 'agenda-14' });
  });
});
