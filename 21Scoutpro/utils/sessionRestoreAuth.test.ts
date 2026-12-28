import { describe, expect, it } from 'vitest';
import {
  isAbortError,
  sessionTokenAfterProfileFailure,
  shouldClearSessionToken,
} from './sessionRestore';

const TOKEN = 'session-token';

describe('restore de sessão depois do login ou da coleta', () => {
  it('só 401 autenticado apaga o token', () => {
    expect(shouldClearSessionToken({ type: 'http', status: 401 })).toBe(true);
    expect(shouldClearSessionToken({ type: 'http', status: 403 })).toBe(false);
    expect(shouldClearSessionToken({ type: 'http', status: 500 })).toBe(false);
    expect(shouldClearSessionToken({ type: 'network' })).toBe(false);
    expect(shouldClearSessionToken({ type: 'abort' })).toBe(false);
  });

  it('401 depois do unmount não limpa o token', () => {
    expect(sessionTokenAfterProfileFailure(TOKEN, { type: 'http', status: 401 })).toBeNull();
    expect(
      sessionTokenAfterProfileFailure(TOKEN, { type: 'http', status: 401 }, { cancelled: true })
    ).toBe(TOKEN);
  });

  it('rede, 5xx e 403 mantêm a sessão', () => {
    expect(sessionTokenAfterProfileFailure(TOKEN, { type: 'http', status: 500 })).toBe(TOKEN);
    expect(sessionTokenAfterProfileFailure(TOKEN, { type: 'network' })).toBe(TOKEN);
    expect(sessionTokenAfterProfileFailure(TOKEN, { type: 'abort' })).toBe(TOKEN);
    expect(sessionTokenAfterProfileFailure(null, { type: 'http', status: 401 })).toBeNull();
  });

  it('AbortError é reconhecido pelo name', () => {
    expect(isAbortError({ name: 'AbortError' })).toBe(true);
    expect(isAbortError(new Error('falhou'))).toBe(false);
    expect(isAbortError(null)).toBe(false);
  });
});
