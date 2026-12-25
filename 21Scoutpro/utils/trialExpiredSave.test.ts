import { describe, expect, it } from 'vitest';
import {
  ApiRequestError,
  PLANS_CTA_HREF,
  PLANS_CTA_LABEL,
  TRIAL_EXPIRED_SAVE_RESULT,
  isEmailNotVerifiedSaveError,
  isTrialExpiredSaveError,
  isTrialExpiredSaveResult,
  notifyTrialExpiredMatchSave,
  trialExpiredMatchSaveMessage,
} from './trialExpiredSave';

describe('trial vencido no save da partida', () => {
  it('402 + trial_expired identifica teste ou assinatura expirada', () => {
    const expired = new ApiRequestError(402, 'trial_expired', 'Seu teste de 30 dias terminou.');
    expect(isTrialExpiredSaveError(expired)).toBe(true);
    expect(isTrialExpiredSaveError(new ApiRequestError(500, 'trial_expired'))).toBe(false);
    expect(isTrialExpiredSaveError(new ApiRequestError(402, 'email_not_verified'))).toBe(false);
    expect(isTrialExpiredSaveError(new Error('trial_expired'))).toBe(false);
  });

  it('403 + email_not_verified não se mistura com trial vencido', () => {
    const err = new ApiRequestError(403, 'email_not_verified', 'Confirme seu e-mail');
    expect(isEmailNotVerifiedSaveError(err)).toBe(true);
    expect(isEmailNotVerifiedSaveError(new ApiRequestError(402, 'trial_expired'))).toBe(false);
  });

  it('o resultado de formulário trial_expired é reconhecido', () => {
    expect(isTrialExpiredSaveResult(TRIAL_EXPIRED_SAVE_RESULT)).toBe(true);
    expect(isTrialExpiredSaveResult('ok')).toBe(false);
  });

  it('mensagem diz que o teste terminou e que os dados continuam na tela', () => {
    const kept = trialExpiredMatchSaveMessage(true);
    expect(kept).toMatch(/período de teste terminou/);
    expect(kept).toMatch(/não foram perdidos/);
    expect(kept).toMatch(/continuam nesta tela/);

    const discarded = trialExpiredMatchSaveMessage(false);
    expect(discarded).toMatch(/período de teste terminou/);
    expect(discarded).not.toMatch(/não foram perdidos/);
  });

  it('CTA abre os planos só quando a pessoa confirma', () => {
    let opened: string | null = null;
    notifyTrialExpiredMatchSave(true, {
      confirm: (message) => {
        expect(message).toMatch(/período de teste terminou/);
        expect(message).toMatch(/ver os planos/i);
        return true;
      },
      open: (url) => {
        opened = url;
      },
    });
    expect(opened).toBe(PLANS_CTA_HREF);
    expect(PLANS_CTA_LABEL).toBe('Ver planos');

    notifyTrialExpiredMatchSave(true, {
      confirm: () => false,
      open: () => {
        throw new Error('não deveria abrir os planos');
      },
    });
  });
});
