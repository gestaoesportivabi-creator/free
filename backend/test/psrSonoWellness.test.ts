import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Request, Response } from 'express';
import { wellnessController, type ClassicIo, type WellnessAccess } from '../src/controllers/wellness.controller';
import type { BemEstarDiarioRepository } from '../src/repositories/bemEstarDiario.repository';
import type { JogadorTenantDb } from '../src/utils/tenantPlayers';

function mockRes() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    headersSent: false,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      this.headersSent = true;
      return this;
    },
  };
}

function mockReq(partial: {
  type?: string;
  body?: unknown;
  role?: string;
  equipeIds?: string[];
}): Request {
  return {
    params: { type: partial.type ?? 'psr-jogo' },
    body: partial.body,
    user: {
      id: 'user-1',
      role_id: partial.role ?? 'ESSENCIAL',
      email: 'coach@example.com',
      name: 'Coach',
    },
    tenantInfo: { equipe_ids: partial.equipeIds ?? ['eq-1'] },
  } as Request;
}

function unusedRepo(): BemEstarDiarioRepository {
  return {
    async findMany() {
      throw new Error('PSR/sono não usa o repositório de bem-estar diário');
    },
    async findFirst() {
      throw new Error('PSR/sono não usa o repositório de bem-estar diário');
    },
    async update() {
      throw new Error('PSR/sono não usa o repositório de bem-estar diário');
    },
    async create() {
      throw new Error('PSR/sono não usa o repositório de bem-estar diário');
    },
  };
}

function playersOf(membership: Record<string, string[]>): JogadorTenantDb {
  return {
    jogador: {
      async findMany(args) {
        const ids = args.where.id.in;
        const teams = args.where.equipes.some.equipeId.in;
        return ids
          .filter((id) => (membership[id] ?? []).some((equipeId) => teams.includes(equipeId)))
          .map((id) => ({ id }));
      },
    },
  };
}

type ClassicCalls = {
  findMany: unknown[];
  findFirst: unknown[];
  update: unknown[];
  create: unknown[];
  jogo: string[];
  resolve: string[];
};

function classicIo(options: {
  listed?: unknown[];
  existing?: { id: string } | null;
  jogoEquipe?: Record<string, string | null>;
  resolved?: Record<string, { id: string; equipeId: string } | null>;
} = {}): { io: ClassicIo; calls: ClassicCalls } {
  const calls: ClassicCalls = {
    findMany: [],
    findFirst: [],
    update: [],
    create: [],
    jogo: [],
    resolve: [],
  };
  const io: ClassicIo = {
    async findMany(args) {
      calls.findMany.push(args);
      return options.listed ?? [];
    },
    async findFirst(args) {
      calls.findFirst.push(args);
      return options.existing ?? null;
    },
    async update(args) {
      calls.update.push(args);
      return { id: options.existing?.id ?? 'updated' };
    },
    async create(args) {
      calls.create.push(args);
      return { id: 'created' };
    },
    async jogoEquipeId(jogoId) {
      calls.jogo.push(jogoId);
      if (options.jogoEquipe && jogoId in options.jogoEquipe) return options.jogoEquipe[jogoId];
      return jogoId === 'jogo-23' ? 'eq-1' : null;
    },
    async resolveJogoId(rawId) {
      calls.resolve.push(rawId);
      if (options.resolved && rawId in options.resolved) return options.resolved[rawId];
      if (rawId === 'jogo-23') return { id: 'jogo-23', equipeId: 'eq-1' };
      return null;
    },
  };
  return { io, calls };
}

function accessFor(
  membership: Record<string, string[]>,
  classic: ClassicIo
): WellnessAccess {
  return { players: playersOf(membership), classic };
}

async function callGet(res: ReturnType<typeof mockRes>, req: Request, access: WellnessAccess) {
  await wellnessController.getAll.call(
    undefined,
    req,
    res as unknown as Response,
    unusedRepo(),
    access
  );
}

async function callSave(res: ReturnType<typeof mockRes>, req: Request, access: WellnessAccess) {
  await wellnessController.saveBulk.call(
    undefined,
    req,
    res as unknown as Response,
    unusedRepo(),
    access
  );
}

describe('GET PSR e qualidade de sono', () => {
  test('PSR de jogo lista só o tenant e esconde atleta de outra equipe', async () => {
    const { io, calls } = classicIo({
      listed: [
        { id: 'own', jogadorId: 'j1', jogoId: 'jogo-23' },
        { id: 'foreign', jogadorId: 'j-a', jogoId: 'jogo-23' },
      ],
    });
    const res = mockRes();
    await callGet(
      res,
      mockReq({ type: 'psr-jogo' }),
      accessFor({ j1: ['eq-1'], 'j-a': ['eq-a'] }, io)
    );
    assert.equal(res.statusCode, 200);
    const data = (res.body as { data: Array<{ id: string }> }).data;
    assert.deepEqual(data.map((row) => row.id), ['own']);
    assert.match(JSON.stringify(calls.findMany[0]), /eq-1/);
    assert.equal(JSON.stringify(calls.findMany[0]).includes('eq-a'), false);
  });

  test('qualidade de sono filtra pela equipe, não pelo jogo', async () => {
    const { io, calls } = classicIo({
      listed: [{ id: 'sono-1', jogadorId: 'j1', equipeId: 'eq-1', valor: 4 }],
    });
    const res = mockRes();
    await callGet(
      res,
      mockReq({ type: 'qualidade-sono' }),
      accessFor({ j1: ['eq-1'] }, io)
    );
    assert.equal(res.statusCode, 200);
    const where = (calls.findMany[0] as { where?: { equipeId?: { in: string[] } } }).where;
    assert.deepEqual(where?.equipeId, { in: ['eq-1'] });
    assert.equal((res.body as { data: unknown[] }).data.length, 1);
  });

  test('técnico sem equipes recebe lista vazia de PSR e sono', async () => {
    const { io, calls } = classicIo({ listed: [{ id: 'nao-deve-sair' }] });
    for (const type of ['psr-jogo', 'psr-treino', 'qualidade-sono']) {
      const res = mockRes();
      await callGet(res, mockReq({ type, equipeIds: [] }), accessFor({}, io));
      assert.equal(res.statusCode, 200);
      assert.deepEqual((res.body as { data: unknown[] }).data, []);
    }
    assert.equal(calls.findMany.length, 0);
  });
});

describe('POST PSR e qualidade de sono', () => {
  test('PSR de jogo aceita o id da agenda e grava no jogo coletado', async () => {
    const { io, calls } = classicIo({
      resolved: { 'agenda-14': { id: 'jogo-23', equipeId: 'eq-1' } },
    });
    const res = mockRes();
    await callSave(
      res,
      mockReq({
        type: 'psr-jogo',
        body: { items: [{ jogadorId: 'j1', jogoId: 'agenda-14', value: 7 }] },
      }),
      accessFor({ j1: ['eq-1'] }, io)
    );
    assert.equal(res.statusCode, 200);
    assert.equal(calls.create.length, 1);
    const created = calls.create[0] as { data: { jogoId: string; valor: number; jogadorId: string } };
    assert.equal(created.data.jogoId, 'jogo-23');
    assert.equal(created.data.valor, 7);
    assert.equal(created.data.jogadorId, 'j1');
    assert.deepEqual(calls.resolve, ['agenda-14']);
  });

  test('PSR de jogo de outro tenant é 404 e não cria linha', async () => {
    const { io, calls } = classicIo({
      resolved: { 'jogo-a': { id: 'jogo-a', equipeId: 'eq-a' } },
    });
    const res = mockRes();
    await callSave(
      res,
      mockReq({
        type: 'psr-jogo',
        body: { items: [{ jogadorId: 'j1', jogoId: 'jogo-a', value: 6 }] },
      }),
      accessFor({ j1: ['eq-1'] }, io)
    );
    assert.equal(res.statusCode, 404);
    assert.equal(calls.create.length, 0);
    assert.equal(calls.update.length, 0);
  });

  test('qualidade de sono grava a data civil e atualiza a linha existente', async () => {
    const createdIo = classicIo();
    const createdRes = mockRes();
    await callSave(
      createdRes,
      mockReq({
        type: 'qualidade-sono',
        body: { items: [{ jogadorId: 'j1', equipeId: 'eq-1', data: '2026-12-14', value: 4 }] },
      }),
      accessFor({ j1: ['eq-1'] }, createdIo.io)
    );
    assert.equal(createdRes.statusCode, 200);
    assert.equal(createdIo.calls.create.length, 1);
    const created = createdIo.calls.create[0] as { data: { data: Date; valor: number; equipeId: string } };
    assert.equal(created.data.valor, 4);
    assert.equal(created.data.equipeId, 'eq-1');
    assert.equal(created.data.data.toISOString(), '2026-12-14T12:00:00.000Z');

    const existingIo = classicIo({ existing: { id: 'sono-1' } });
    const updatedRes = mockRes();
    await callSave(
      updatedRes,
      mockReq({
        type: 'qualidade-sono',
        body: { items: [{ jogadorId: 'j1', equipeId: 'eq-1', data: '2026-12-14', value: 2 }] },
      }),
      accessFor({ j1: ['eq-1'] }, existingIo.io)
    );
    assert.equal(updatedRes.statusCode, 200);
    assert.equal(existingIo.calls.update.length, 1);
    assert.equal(existingIo.calls.create.length, 0);
    assert.equal((existingIo.calls.update[0] as { data: { valor: number } }).data.valor, 2);
  });

  test('sono de equipe alheia é 404; valor inválido é 400; data inválida é 400', async () => {
    const foreign = classicIo();
    const foreignRes = mockRes();
    await callSave(
      foreignRes,
      mockReq({
        type: 'qualidade-sono',
        body: { items: [{ jogadorId: 'j1', equipeId: 'eq-a', data: '2026-12-14', value: 3 }] },
      }),
      accessFor({ j1: ['eq-1'] }, foreign.io)
    );
    assert.equal(foreignRes.statusCode, 404);
    assert.equal(foreign.calls.create.length, 0);

    const invalid = classicIo();
    const invalidRes = mockRes();
    await callSave(
      invalidRes,
      mockReq({
        type: 'psr-treino',
        body: { items: [{ jogadorId: 'j1', equipeId: 'eq-1', data: '2026-12-14', value: 'alto' }] },
      }),
      accessFor({ j1: ['eq-1'] }, invalid.io)
    );
    assert.equal(invalidRes.statusCode, 400);
    assert.equal(invalid.calls.create.length, 0);

    const badDate = classicIo();
    const badDateRes = mockRes();
    await callSave(
      badDateRes,
      mockReq({
        type: 'qualidade-sono',
        body: { items: [{ jogadorId: 'j1', equipeId: 'eq-1', data: '2026-02-31', value: 3 }] },
      }),
      accessFor({ j1: ['eq-1'] }, badDate.io)
    );
    assert.equal(badDateRes.statusCode, 400);
    assert.equal(badDate.calls.create.length, 0);
  });

  test('jogador de outro tenant não grava PSR nem sono', async () => {
    const psr = classicIo({ resolved: { 'jogo-23': { id: 'jogo-23', equipeId: 'eq-1' } } });
    const psrRes = mockRes();
    await callSave(
      psrRes,
      mockReq({
        type: 'psr-jogo',
        body: { items: [{ jogadorId: 'j-a', jogoId: 'jogo-23', value: 5 }] },
      }),
      accessFor({ j1: ['eq-1'], 'j-a': ['eq-a'] }, psr.io)
    );
    assert.equal(psrRes.statusCode, 404);
    assert.equal(psr.calls.create.length, 0);

    const sono = classicIo();
    const sonoRes = mockRes();
    await callSave(
      sonoRes,
      mockReq({
        type: 'qualidade-sono',
        body: { items: [{ jogadorId: 'j-a', equipeId: 'eq-1', data: '2026-12-14', value: 5 }] },
      }),
      accessFor({ j1: ['eq-1'], 'j-a': ['eq-a'] }, sono.io)
    );
    assert.equal(sonoRes.statusCode, 404);
    assert.equal(sono.calls.create.length, 0);
  });
});
