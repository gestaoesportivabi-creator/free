import { describe, expect, it, vi } from 'vitest';
import type { MatchRecord, PostMatchEvent } from '../types';
import { isUnconfirmedSaveError, verifyPostMatchEventLog, warnIfEventLogUnverified } from './verifyPostMatchEventLog';

function event(id: string): PostMatchEvent {
  return { id, time: '01:00', period: '1T', playerId: 'p1', action: 'goal', tipo: 'gol', subtipo: '' };
}

function match(partial: Partial<MatchRecord> & Pick<MatchRecord, 'id'>): MatchRecord {
  return {
    date: '2026-10-19',
    opponent: 'J2-1',
    result: 'V',
    goalsFor: 1,
    goalsAgainst: 0,
    playerStats: {},
    teamStats: {
      goals: 1,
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
    postMatchEventLog: [event('e1'), event('e2')],
    ...partial,
  };
}

describe('verifyPostMatchEventLog', () => {
  it('GET 404 não descarta a coleta local nem troca o id', async () => {
    const saved = match({ id: 'jogo-1' });
    const result = await verifyPostMatchEventLog(saved, 2, async () => null);
    expect(result.status).toBe('unavailable');
    expect(result.match).toBe(saved);
    expect(result.match.postMatchEventLog).toHaveLength(2);
    expect(result.match.id).toBe('jogo-1');
  });

  it('GET que lança mantém o payload do PUT', async () => {
    const saved = match({ id: 'jogo-1' });
    const result = await verifyPostMatchEventLog(saved, 2, async () => {
      throw new Error('Estatísticas do jogo com ID jogo-1 não encontrado');
    });
    expect(result.status).toBe('unavailable');
    expect(result.match.postMatchEventLog?.map((item) => item.id)).toEqual(['e1', 'e2']);
  });

  it('fita mais curta no GET não substitui a coleta enviada', async () => {
    const saved = match({ id: 'jogo-1' });
    const result = await verifyPostMatchEventLog(
      saved,
      2,
      async () => match({ id: 'jogo-1', postMatchEventLog: [event('e1')] })
    );
    expect(result.status).toBe('shorter');
    expect(result.serverLogLength).toBe(1);
    expect(result.match.postMatchEventLog).toHaveLength(2);
  });

  it('GET com a fita em texto JSON ainda confirma a coleta', async () => {
    const saved = match({ id: 'jogo-1' });
    const result = await verifyPostMatchEventLog(
      saved,
      2,
      async () => match({ id: 'jogo-1', postMatchEventLog: JSON.stringify([event('e1'), event('e2')]) as unknown as PostMatchEvent[] })
    );
    expect(result.status).toBe('confirmed');
    expect(result.match.postMatchEventLog).toHaveLength(2);
  });

  it('GET confirmado pode adotar a fita do servidor quando ela cobre o envio', async () => {
    const saved = match({ id: 'jogo-1', opponent: 'local' });
    const result = await verifyPostMatchEventLog(
      saved,
      2,
      async () => match({ id: 'jogo-1', opponent: 'servidor', postMatchEventLog: [event('e1'), event('e2')] })
    );
    expect(result.status).toBe('confirmed');
    expect(result.match.opponent).toBe('servidor');
    expect(result.match.postMatchEventLog).toHaveLength(2);
  });

  it('GET em_andamento não rebaixa uma coleta que o PUT devolveu encerrada', async () => {
    const saved = match({ id: 'jogo-1', status: 'encerrado' });
    const result = await verifyPostMatchEventLog(
      saved,
      2,
      async () => match({ id: 'jogo-1', status: 'em_andamento', postMatchEventLog: [event('e1'), event('e2')] })
    );
    expect(result.status).toBe('confirmed');
    expect(result.match.status).toBe('encerrado');
    expect(result.match.postMatchEventLog).toHaveLength(2);
  });
});

describe('aviso da fita', () => {
  it('não avisa quando o PUT já devolveu a fita completa, e avisa uma vez se ela sumiu', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const saved = match({ id: 'jogo-aviso-completo' });
    warnIfEventLogUnverified('unavailable', saved, 2);
    expect(warn).not.toHaveBeenCalled();

    const missing = match({ id: 'jogo-aviso-ausente', postMatchEventLog: [] });
    warnIfEventLogUnverified('unavailable', missing, 2);
    warnIfEventLogUnverified('unavailable', missing, 2);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('retry depois de timeout', () => {
  it('trata abort do cliente e o timeout de 30s da transação como save não confirmado', () => {
    expect(isUnconfirmedSaveError(new Error('Tempo esgotado. Verifique sua conexão e tente novamente.'))).toBe(true);
    expect(
      isUnconfirmedSaveError(
        new Error('Transaction already closed. The timeout for this transaction was 30000 ms')
      )
    ).toBe(true);
    expect(isUnconfirmedSaveError(new Error('Falha ao carregar o recurso (HTTP 500).'))).toBe(false);
  });
});
