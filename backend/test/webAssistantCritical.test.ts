import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Request, Response } from 'express';
import { webAssistantController } from '../src/controllers/webAssistant.controller';
import {
  buildSessionSystemPrompt,
  checkRateLimit,
} from '../src/services/webAssistant.service';
import {
  resetSharedAssistantStore,
} from '../src/services/sharedAssistant.simulator';

function mockRes() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
}

describe('assistente web — modelo, prompt e limite', () => {
  it('o assistente web não depende de credencial Hermes', async () => {
    const { isSharedAssistantEnabled } = await import('../src/services/sharedAssistant.simulator');
    assert.equal(isSharedAssistantEnabled(), true);
  });

  it('o prompt da sessão carrega userId e equipes e não mistura outro tenant', () => {
    const prompt = buildSessionSystemPrompt({
      userId: 'user-a',
      role: 'ESSENCIAL',
      name: 'Coach A',
      tenantInfo: { tecnico_id: 'tec-a', equipe_ids: ['eq-a', 'eq-a2'] },
    });
    assert.match(prompt, /userId=user-a/);
    assert.match(prompt, /equipeIds=eq-a,eq-a2/);
    assert.match(prompt, /X-Scout21-User-Id: user-a/);
    assert.equal(prompt.includes('eq-b'), false);
    assert.equal(prompt.includes('ADMINISTRADOR da plataforma'), false);
  });

  it('admin recebe o bloco de plataforma; técnico não', () => {
    const admin = buildSessionSystemPrompt({
      userId: 'admin-1',
      role: 'ADMINISTRADOR',
      name: 'Admin',
      tenantInfo: { tecnico_id: 'tec-admin', equipe_ids: [] },
    });
    assert.match(admin, /ADMINISTRADOR da plataforma/);
    assert.match(admin, /\/admin\/platform\/overview/);
  });

  it('checkRateLimit libera 30 mensagens e bloqueia a 31ª no mesmo minuto', () => {
    const userId = `rate-${Date.now()}-${Math.random()}`;
    for (let i = 0; i < 30; i += 1) {
      assert.equal(checkRateLimit(userId), true);
    }
    assert.equal(checkRateLimit(userId), false);
    assert.equal(checkRateLimit(`${userId}-other`), true);
  });
});

describe('POST /web-assistant/chat/stream sem Hermes', () => {
  it('a rota do simulador não grava auditoria no banco', async () => {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const { dirname, join } = await import('node:path');
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(join(here, '../src/controllers/webAssistant.controller.ts'), 'utf8');
    assert.equal(source.includes('logAssistantAudit'), false);
    assert.equal(source.includes('coachAssistantAudit'), false);
  });

  it('sem teamId e messageId a rota recusa e não chama Hermes', async () => {
    resetSharedAssistantStore();
    const req = {
      user: { id: 'u-1', email: 'coach@example.com', name: 'Coach', role_id: 'ESSENCIAL' },
      tenantInfo: { tecnico_id: 'tec-1', equipe_ids: ['eq-1'] },
      body: { messages: [{ role: 'user', content: 'oi' }] },
      header: () => undefined,
    } as unknown as Request;
    const res = mockRes();
    await webAssistantController.chatStream(req, res as unknown as Response);
    assert.equal(res.statusCode, 400);
    assert.equal((res.body as { success: boolean }).success, false);
  });
});
