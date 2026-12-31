/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  canStartScoutAgain,
  consumeReturnToGameList,
  isRememberedFinalizedMatch,
  peekReturnToGameList,
  rememberFinalizedMatch,
} from './finalizedMatchNav';

describe('Voltar depois da análise não reabre a coleta encerrada', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('partida finalizada não pode iniciar o scout de novo', () => {
    rememberFinalizedMatch('jogo-1');
    expect(isRememberedFinalizedMatch('jogo-1')).toBe(true);
    expect(canStartScoutAgain({ id: 'jogo-1', status: 'disponivel' })).toBe(false);
    expect(canStartScoutAgain({ id: 'jogo-1', status: 'encerrado' })).toBe(false);
    expect(canStartScoutAgain({ id: 'jogo-2', status: 'disponivel' })).toBe(true);
    expect(peekReturnToGameList()).toBe(true);
    expect(consumeReturnToGameList()).toBe(true);
    expect(peekReturnToGameList()).toBe(false);
  });
});
