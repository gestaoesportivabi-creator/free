import { describe, expect, it } from 'vitest';
import { userFacingError, userFacingHttpError } from './userFacingError';
import { ApiRequestError } from './trialExpiredSave';

describe('userFacingError', () => {
  it('traduz código cru de teste vencido', () => {
    expect(userFacingError('trial_expired')).toMatch(/teste terminou/i);
    expect(userFacingError(new ApiRequestError(402, 'trial_expired', 'trial_expired'))).toMatch(/teste terminou/i);
  });

  it('esconde status HTTP cru', () => {
    expect(userFacingError('Erro 500')).toMatch(/servidor/i);
    expect(userFacingHttpError(500, 'Erro 500')).toMatch(/servidor/i);
    expect(userFacingHttpError(401)).toMatch(/sessão expirou/i);
  });

  it('mantém mensagem já em português', () => {
    expect(userFacingError('Não foi possível salvar o atleta no servidor.')).toBe(
      'Não foi possível salvar o atleta no servidor.'
    );
  });

  it('traduz falha de rede', () => {
    expect(userFacingError(new Error('Failed to fetch'))).toMatch(/conexão/i);
  });
});
