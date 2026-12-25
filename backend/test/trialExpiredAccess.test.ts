import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Subscription } from '@prisma/client';
import {
  computeTrialEnd,
  daysUntil,
  resolveEffectiveAccess,
  resolveSessionPlanName,
} from '../src/utils/subscription.helper';
import { isQaTestEmail } from '../src/utils/qaEmail';
import { validateSignup } from '../src/utils/signup.validation';

function sub(partial: Partial<Subscription> & Pick<Subscription, 'status'>): Subscription {
  const createdAt = partial.createdAt ?? new Date('2026-08-06T15:54:09.544Z');
  return {
    id: 'sub-1',
    userId: 'user-1',
    plan: 'PERFORMANCE',
    trialStartedAt: null,
    trialEndsAt: null,
    currentPeriodEnd: null,
    canceledAt: null,
    provider: null,
    providerCustomerId: null,
    providerSubscriptionId: null,
    createdAt,
    updatedAt: createdAt,
    ...partial,
  } as Subscription;
}

describe('resolveEffectiveAccess — trial vencido', () => {
  const now = new Date('2026-12-25T15:00:00.000Z');

  it('administrador nunca expira', () => {
    const access = resolveEffectiveAccess(
      { roleName: 'ADMINISTRADOR' },
      sub({ status: 'expired', trialEndsAt: new Date('2026-01-01T00:00:00.000Z') }),
      now
    );
    assert.equal(access.isExpired, false);
    assert.equal(access.plan, 'ADMINISTRADOR');
  });

  it('conta sem assinatura mantém o acesso legado', () => {
    const access = resolveEffectiveAccess({ roleName: 'ESSENCIAL' }, null, now);
    assert.equal(access.isExpired, false);
    assert.equal(access.status, 'active');
  });

  it('trialing com trialEndsAt no passado vira expired e corta escrita', () => {
    const endsAt = new Date('2026-12-01T00:00:00.000Z');
    const access = resolveEffectiveAccess(
      { roleName: 'ESSENCIAL' },
      sub({ status: 'trialing', plan: 'PERFORMANCE', trialEndsAt: endsAt }),
      now
    );
    assert.equal(access.isExpired, true);
    assert.equal(access.status, 'expired');
    assert.equal(access.isTrialing, false);
    assert.equal(access.trialDaysRemaining, 0);
    assert.equal(access.plan, 'ESSENCIAL');
  });

  it('trialing sem trialEndsAt também conta como vencido', () => {
    const access = resolveEffectiveAccess(
      { roleName: 'ESSENCIAL' },
      sub({ status: 'trialing', trialEndsAt: null }),
      now
    );
    assert.equal(access.isExpired, true);
  });

  it('trialing ainda no prazo libera PERFORMANCE e conta os dias restantes', () => {
    const endsAt = new Date('2026-12-30T15:00:00.000Z');
    const access = resolveEffectiveAccess(
      { roleName: 'ESSENCIAL' },
      sub({ status: 'trialing', plan: 'PERFORMANCE', trialEndsAt: endsAt }),
      now
    );
    assert.equal(access.isExpired, false);
    assert.equal(access.isTrialing, true);
    assert.equal(access.plan, 'PERFORMANCE');
    assert.equal(access.trialDaysRemaining, 5);
  });

  it('status expired e canceled bloqueiam escrita', () => {
    for (const status of ['expired', 'canceled'] as const) {
      const access = resolveEffectiveAccess(
        { roleName: 'COMPETICAO' },
        sub({ status, plan: 'COMPETICAO' }),
        now
      );
      assert.equal(access.isExpired, true);
      assert.equal(access.plan, 'ESSENCIAL');
    }
  });

  it('assinatura active não expira por data de trial', () => {
    const access = resolveEffectiveAccess(
      { roleName: 'ESSENCIAL' },
      sub({ status: 'active', plan: 'COMPETICAO', trialEndsAt: new Date('2026-01-01T00:00:00.000Z') }),
      now
    );
    assert.equal(access.isExpired, false);
    assert.equal(access.plan, 'COMPETICAO');
  });
});

describe('helpers de trial e QA', () => {
  it('daysUntil nunca fica negativo', () => {
    const now = new Date('2026-12-25T00:00:00.000Z');
    assert.equal(daysUntil(new Date('2026-12-24T00:00:00.000Z'), now), 0);
    assert.equal(daysUntil(new Date('2026-12-26T00:00:00.000Z'), now), 1);
  });

  it('computeTrialEnd soma os dias em milissegundos', () => {
    const start = new Date('2026-11-25T12:00:00.000Z');
    assert.equal(computeTrialEnd(start, 30).toISOString(), '2026-12-25T12:00:00.000Z');
  });

  it('e-mail de QA conhecido não é conta comum', () => {
    assert.equal(isQaTestEmail('qa.scout21+jose@example.com'), true);
    assert.equal(isQaTestEmail('qa.scout21@example.com'), true);
    assert.equal(isQaTestEmail('coach@qa.scout21.local'), true);
    assert.equal(isQaTestEmail('coach@example.com'), false);
  });

  it('resolveSessionPlanName devolve PERFORMANCE durante o trial', async () => {
    const plan = await resolveSessionPlanName(
      {
        subscription: {
          findUnique: async () =>
            sub({
              status: 'trialing',
              plan: 'PERFORMANCE',
              trialEndsAt: new Date(Date.now() + 5 * 86_400_000),
            }),
        },
      },
      'user-1',
      'ESSENCIAL',
      false
    );
    assert.equal(plan, 'PERFORMANCE');
  });

  it('atleta não recebe planName próprio', async () => {
    const plan = await resolveSessionPlanName(
      { subscription: { findUnique: async () => null } },
      'ath-1',
      'ATLETA',
      true
    );
    assert.equal(plan, undefined);
  });
});

describe('validateSignup — cadastro público', () => {
  const valid = {
    name: 'Técnico Teste',
    email: 'tecnico@example.com',
    password: 'senha123',
    teamName: 'Time QA',
    acceptedTerms: true,
  };

  it('aceita cadastro completo e normaliza o e-mail', () => {
    const result = validateSignup({ ...valid, email: '  Tecnico@Example.COM ' });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.email, 'tecnico@example.com');
  });

  it('recusa senha curta, e-mail descartável e termos não aceitos', () => {
    const short = validateSignup({ ...valid, password: 'abc' });
    assert.equal(short.ok, false);
    if (!short.ok) assert.equal(short.failure.code, 'password_too_short');

    const disposable = validateSignup({ ...valid, email: 'x@mailinator.com' });
    assert.equal(disposable.ok, false);
    if (!disposable.ok) assert.equal(disposable.failure.code, 'disposable_email');

    const terms = validateSignup({ ...valid, acceptedTerms: false });
    assert.equal(terms.ok, false);
    if (!terms.ok) assert.equal(terms.failure.code, 'terms_not_accepted');
  });
});
