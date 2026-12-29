import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createMemoryMatchRepository } from '../src/repositories/matchLifecycle.memory';
import { calendarBadgeForMatch, resolveMatchStatus } from '../src/contracts/matchLifecycle';
import { matchDetailSchema } from '../src/contracts/matchContract';

describe('repositório do ciclo da partida', () => {
  test('criar, coletar, encerrar, finalizar e ler pós-jogo', () => {
    const repo = createMemoryMatchRepository('eq-1');
    const created = repo.create({ opponent: 'Rival', date: '2026-12-30' });
    assert.equal(created.status, 'AGENDADA');
    assert.equal(created.startedAt, null);
    assert.deepEqual(created.postMatchEventLog, []);
    assert.equal(calendarBadgeForMatch(created), 'disponivel');

    const collected = repo.collect(created.id, 'eq-1', { id: 'e1', action: 'passCorrect' });
    assert.equal(collected.status, 'EM_ANDAMENTO');
    assert.ok(collected.startedAt);
    assert.equal(collected.postMatchEventLog.length, 1);
    assert.equal(calendarBadgeForMatch(collected), 'incompleto');

    const closed = repo.close(created.id, 'eq-1');
    assert.equal(closed.status, 'ENCERRADA');
    assert.ok(closed.endedAt);
    assert.equal(closed.finalizedAt, null);
    assert.equal(calendarBadgeForMatch(closed), 'incompleto');

    const finalized = repo.finalize(created.id, 'eq-1');
    assert.equal(finalized.status, 'FINALIZADA');
    assert.ok(finalized.finalizedAt);

    const detail = repo.getById(created.id, 'eq-1');
    const parsed = matchDetailSchema.parse({
      id: detail.id,
      opponent: detail.opponent,
      date: detail.date,
      status: detail.status,
      postMatchEventLog: detail.postMatchEventLog,
      startedAt: detail.startedAt?.toISOString() ?? null,
      endedAt: detail.endedAt?.toISOString() ?? null,
      finalizedAt: detail.finalizedAt?.toISOString() ?? null,
    });
    assert.equal(parsed.status, 'FINALIZADA');
    assert.equal(Array.isArray(parsed.postMatchEventLog), true);
    assert.equal(calendarBadgeForMatch(detail), 'finalizado');
  });

  test('outro tenant não lê a partida', () => {
    const repo = createMemoryMatchRepository('eq-1');
    const created = repo.create({ opponent: 'Rival', date: '2026-12-30' });
    assert.throws(() => repo.getById(created.id, 'eq-outro'), /tenant/);
  });

  test('próximo jogo ignora partida finalizada e pega a agendada', () => {
    const repo = createMemoryMatchRepository('eq-1');
    const past = repo.create({ opponent: 'Velho', date: '2026-12-20' });
    repo.collect(past.id, 'eq-1', { id: 'e1', action: 'goal' });
    repo.close(past.id, 'eq-1');
    repo.finalize(past.id, 'eq-1');
    const upcoming = repo.create({ opponent: 'Novo', date: '2026-12-31' });

    const listed = repo.list('eq-1');
    const next = listed
      .filter((row) => resolveMatchStatus(row) !== 'FINALIZADA' && resolveMatchStatus(row) !== 'CANCELADA')
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    assert.equal(next?.id, upcoming.id);
    assert.equal(next?.status, 'AGENDADA');
  });
});
