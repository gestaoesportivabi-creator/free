import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { Request, Response } from 'express';
import prisma from '../src/config/database';
import { env } from '../src/config/env';
import { authController } from '../src/controllers/auth.controller';
import { authEmailController } from '../src/controllers/authEmail.controller';
import { emailKey, rateLimit } from '../src/middleware/rateLimit.middleware';
import { requireActiveSubscription } from '../src/middleware/subscription.middleware';
import {
  buildFrontendAuthUrl,
  getTokenTtlHours,
  getTokenTtlMinutes,
} from '../src/services/email/authToken.service';
import { renderMagicLinkEmail } from '../src/services/email/templates/magic-link';
import { normalizeAccessEmail } from '../src/utils/athleteAccount.helper';

type JsonBody = Record<string, unknown>;

function mockRes() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
  };
}

function mockReq(partial: { body?: unknown; headers?: Record<string, string>; method?: string }): Request {
  return {
    body: partial.body ?? {},
    headers: partial.headers ?? {},
    method: partial.method ?? 'POST',
    socket: { remoteAddress: '127.0.0.1' },
  } as Request;
}

const originals = {
  userFindUnique: prisma.user.findUnique.bind(prisma.user),
  userUpdate: prisma.user.update.bind(prisma.user),
  tokenFindFirst: prisma.emailAuthToken.findFirst.bind(prisma.emailAuthToken),
  tokenUpdate: prisma.emailAuthToken.update.bind(prisma.emailAuthToken),
  tokenUpdateMany: prisma.emailAuthToken.updateMany.bind(prisma.emailAuthToken),
  tokenCreate: prisma.emailAuthToken.create.bind(prisma.emailAuthToken),
  transaction: prisma.$transaction.bind(prisma),
  subscriptionFindUnique: prisma.subscription.findUnique.bind(prisma.subscription),
  emailDisabled: env.EMAIL_DISABLED,
};

function restorePrisma() {
  prisma.user.findUnique = originals.userFindUnique;
  prisma.user.update = originals.userUpdate;
  prisma.emailAuthToken.findFirst = originals.tokenFindFirst;
  prisma.emailAuthToken.update = originals.tokenUpdate;
  prisma.emailAuthToken.updateMany = originals.tokenUpdateMany;
  prisma.emailAuthToken.create = originals.tokenCreate;
  prisma.$transaction = originals.transaction;
  prisma.subscription.findUnique = originals.subscriptionFindUnique;
  env.EMAIL_DISABLED = originals.emailDisabled;
}

afterEach(() => {
  restorePrisma();
});

describe('magic-link — contrato de token e URL', () => {
  it('magic link vale 15 minutos; reset 60; verificação 24h', () => {
    assert.equal(getTokenTtlMinutes('magic_link'), 15);
    assert.equal(getTokenTtlMinutes('password_reset'), 60);
    assert.equal(getTokenTtlMinutes('email_verify'), 24 * 60);
    assert.equal(getTokenTtlHours('email_verify'), 24);
  });

  it('monta o link no FRONTEND_URL e escapa o token na query', () => {
    const url = buildFrontendAuthUrl('/login/magic-link', 'abc+/=');
    assert.match(url, /\/login\/magic-link\?token=/);
    assert.equal(url.includes('abc+/='), false);
    assert.match(url, /token=abc%2B%2F%3D/);
    assert.equal(url.startsWith(env.FRONTEND_URL.replace(/\/$/, '')), true);
  });

  it('o e-mail de magic link cita 15 minutos e escapa HTML no nome e no URL', () => {
    const rendered = renderMagicLinkEmail({
      recipientName: '<script>x</script>',
      loginUrl: 'https://example.com/login/magic-link?token=a&b=1',
      expiresMinutes: 15,
    });
    assert.equal(rendered.subject, 'Seu link de acesso — SCOUT21');
    assert.match(rendered.html, /15 minutos/);
    assert.match(rendered.html, /&lt;script&gt;x&lt;\/script&gt;/);
    assert.equal(rendered.html.includes('<script>x</script>'), false);
    assert.match(rendered.html, /token=a&amp;b=1/);
  });

  it('normaliza o e-mail de acesso antes de procurar a conta', () => {
    assert.equal(normalizeAccessEmail('  Coach@Example.COM '), 'coach@example.com');
  });
});

describe('POST /auth/magic-link', () => {
  it('e-mail vazio é 400 e não consulta o banco', async () => {
    let queried = 0;
    prisma.user.findUnique = (async () => {
      queried += 1;
      return null;
    }) as typeof prisma.user.findUnique;

    const res = mockRes();
    await authEmailController.requestMagicLink(mockReq({ body: { email: '   ' } }), res as unknown as Response);
    assert.equal(res.statusCode, 400);
    assert.equal((res.body as JsonBody).success, false);
    assert.equal(queried, 0);
  });

  it('conta inexistente devolve a mesma mensagem genérica, sem revelar o cadastro', async () => {
    prisma.user.findUnique = (async () => null) as typeof prisma.user.findUnique;
    const res = mockRes();
    await authEmailController.requestMagicLink(
      mockReq({ body: { email: 'ninguem@example.com' } }),
      res as unknown as Response
    );
    assert.equal(res.statusCode, 200);
    const body = res.body as JsonBody;
    assert.equal(body.success, true);
    assert.match(String(body.message), /Se existir uma conta com este e-mail/);
  });

  it('conta inativa também recebe a mensagem genérica e não gera token', async () => {
    let created = 0;
    prisma.user.findUnique = (async () => ({
      id: 'u-inactive',
      email: 'inativo@example.com',
      name: 'Inativo',
      isActive: false,
    })) as typeof prisma.user.findUnique;
    prisma.emailAuthToken.create = (async () => {
      created += 1;
      return { id: 'tok' };
    }) as typeof prisma.emailAuthToken.create;

    const res = mockRes();
    await authEmailController.requestMagicLink(
      mockReq({ body: { email: 'inativo@example.com' } }),
      res as unknown as Response
    );
    assert.equal(res.statusCode, 200);
    assert.equal((res.body as JsonBody).success, true);
    assert.equal(created, 0);
  });

  it('conta ativa gera token em memória e não envia e-mail real', async () => {
    env.EMAIL_DISABLED = true;
    const created: unknown[] = [];
    prisma.user.findUnique = (async (args: { where: { email?: string } }) => {
      assert.equal(args.where.email, 'coach@example.com');
      return {
        id: 'u-1',
        email: 'coach@example.com',
        name: 'Coach',
        isActive: true,
      };
    }) as typeof prisma.user.findUnique;
    prisma.emailAuthToken.updateMany = (async () => ({ count: 0 })) as typeof prisma.emailAuthToken.updateMany;
    prisma.emailAuthToken.create = (async (args: { data: { userId: string; purpose: string } }) => {
      created.push(args.data);
      return { id: 'tok-1', ...args.data };
    }) as typeof prisma.emailAuthToken.create;
    prisma.$transaction = (async (ops: unknown) => {
      if (Array.isArray(ops)) return Promise.all(ops);
      throw new Error('transação inesperada');
    }) as typeof prisma.$transaction;

    const res = mockRes();
    await authEmailController.requestMagicLink(
      mockReq({ body: { email: '  Coach@Example.COM ' } }),
      res as unknown as Response
    );
    assert.equal(res.statusCode, 200);
    assert.equal((res.body as JsonBody).success, true);
    assert.equal(created.length, 1);
    assert.equal((created[0] as { userId: string }).userId, 'u-1');
    assert.equal((created[0] as { purpose: string }).purpose, 'magic_link');
  });
});

describe('POST /auth/magic-link/verify', () => {
  it('token vazio é 400', async () => {
    const res = mockRes();
    await authEmailController.verifyMagicLink(mockReq({ body: { token: '' } }), res as unknown as Response);
    assert.equal(res.statusCode, 400);
    assert.equal((res.body as JsonBody).error, 'Token é obrigatório');
  });

  it('token inválido ou expirado é 400', async () => {
    prisma.emailAuthToken.findFirst = (async () => null) as typeof prisma.emailAuthToken.findFirst;
    const res = mockRes();
    await authEmailController.verifyMagicLink(
      mockReq({ body: { token: 'nao-vale' } }),
      res as unknown as Response
    );
    assert.equal(res.statusCode, 400);
    assert.equal((res.body as JsonBody).error, 'Link inválido ou expirado');
  });

  it('token válido abre sessão JWT sem gravar no banco real', async () => {
    const used: string[] = [];
    prisma.emailAuthToken.findFirst = (async () => ({
      id: 'tok-ok',
      userId: 'u-1',
    })) as typeof prisma.emailAuthToken.findFirst;
    prisma.emailAuthToken.update = (async (args: { where: { id: string } }) => {
      used.push(args.where.id);
      return { id: args.where.id };
    }) as typeof prisma.emailAuthToken.update;
    prisma.user.findUnique = (async () => ({
      id: 'u-1',
      email: 'coach@example.com',
      name: 'Coach',
      isActive: true,
      jogadorId: null,
      role: { name: 'ESSENCIAL' },
    })) as typeof prisma.user.findUnique;
    prisma.user.update = (async () => ({ id: 'u-1' })) as typeof prisma.user.update;
    prisma.subscription.findUnique = (async () => null) as typeof prisma.subscription.findUnique;

    const res = mockRes();
    await authEmailController.verifyMagicLink(
      mockReq({ body: { token: 'token-valido' } }),
      res as unknown as Response
    );
    assert.equal(res.statusCode, 200);
    const body = res.body as { success: boolean; data: { token: string; user: { email: string; role: string } } };
    assert.equal(body.success, true);
    assert.equal(typeof body.data.token, 'string');
    assert.equal(body.data.token.split('.').length, 3);
    assert.equal(body.data.user.email, 'coach@example.com');
    assert.equal(body.data.user.role, 'TECNICO');
    assert.deepEqual(used, ['tok-ok']);
  });

  it('usuário inativo no verify responde 401', async () => {
    prisma.emailAuthToken.findFirst = (async () => ({
      id: 'tok-off',
      userId: 'u-off',
    })) as typeof prisma.emailAuthToken.findFirst;
    prisma.emailAuthToken.update = (async () => ({ id: 'tok-off' })) as typeof prisma.emailAuthToken.update;
    prisma.user.findUnique = (async () => ({
      id: 'u-off',
      email: 'off@example.com',
      name: 'Off',
      isActive: false,
      jogadorId: null,
      role: { name: 'ESSENCIAL' },
    })) as typeof prisma.user.findUnique;

    const res = mockRes();
    await authEmailController.verifyMagicLink(
      mockReq({ body: { token: 'token-inativo' } }),
      res as unknown as Response
    );
    assert.equal(res.statusCode, 401);
    assert.equal((res.body as JsonBody).error, 'Conta inativa');
  });
});

describe('login e rate-limit de e-mail', () => {
  it('login sem senha é 400', async () => {
    const res = mockRes();
    await authController.login(mockReq({ body: { email: 'coach@example.com' } }), res as unknown as Response);
    assert.equal(res.statusCode, 400);
    assert.match(String((res.body as JsonBody).error), /obrigatórios/);
  });

  it('emailKey do magic-link ignora maiúsculas e espaços', () => {
    const keyFrom = emailKey('auth-email');
    assert.equal(keyFrom(mockReq({ body: { email: '  Coach@Example.COM ' } })), 'auth-email:email:coach@example.com');
    assert.equal(keyFrom(mockReq({ body: {} })), null);
  });

  it('a sexta tentativa no mesmo e-mail devolve 429 rate_limited', () => {
    const limiter = rateLimit({
      scope: `auth-email-test-${Date.now()}`,
      windowMs: 60_000,
      max: 5,
      keyFrom: emailKey('auth-email'),
      message: 'Muitas solicitações para este e-mail. Aguarde alguns minutos e tente novamente.',
    });
    const req = mockReq({ body: { email: 'coach@example.com' } });
    let passed = 0;
    for (let i = 0; i < 5; i += 1) {
      const res = mockRes();
      limiter(req, res as unknown as Response, () => {
        passed += 1;
      });
    }
    const blocked = mockRes();
    limiter(req, blocked as unknown as Response, () => {
      throw new Error('não deveria passar');
    });
    assert.equal(passed, 5);
    assert.equal(blocked.statusCode, 429);
    assert.equal((blocked.body as JsonBody).error, 'rate_limited');
  });
});

describe('requireActiveSubscription no save', () => {
  it('GET passa mesmo com trial vencido', () => {
    const req = mockReq({ method: 'GET' }) as Request & { access?: { isExpired: boolean } };
    req.access = { isExpired: true } as Request['access'];
    let nextCalled = 0;
    const res = mockRes();
    requireActiveSubscription()(req, res as unknown as Response, () => {
      nextCalled += 1;
    });
    assert.equal(nextCalled, 1);
    assert.equal(res.statusCode, 200);
  });

  it('PUT com trial vencido responde 402 trial_expired', () => {
    const req = mockReq({ method: 'PUT' }) as Request & { access?: { isExpired: boolean; trialEndsAt: Date } };
    req.access = { isExpired: true, trialEndsAt: new Date('2026-01-01T00:00:00.000Z') } as Request['access'];
    const res = mockRes();
    requireActiveSubscription()(req, res as unknown as Response, () => {
      throw new Error('escrita expirada não pode seguir');
    });
    assert.equal(res.statusCode, 402);
    const body = res.body as JsonBody;
    assert.equal(body.error, 'trial_expired');
    assert.equal(body.success, false);
  });
});
