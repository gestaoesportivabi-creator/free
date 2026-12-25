import { describe, expect, it } from 'vitest';
import { getMatchClockEventRule } from './matchClockEventRules';

describe('regras de pausa dos lances na coleta', () => {
  it('passe, desarme e lateral não pausam o pad', () => {
    for (const type of ['pass', 'tackle', 'save', 'block', 'corner', 'lateral'] as const) {
      const rule = getMatchClockEventRule(type);
      expect(rule.pauseBeforeFlow).toBe('none');
      expect(rule.pauseAfterRegister).toBe('none');
      expect(rule.exigeConfirmacao).toBe(false);
    }
  });

  it('chute em qualquer resultado segue sem pausa; resultado ausente cai em no gol', () => {
    for (const result of ['inside', 'outside', 'post', 'blocked', undefined, 'desconhecido']) {
      const rule = getMatchClockEventRule('shot', result);
      expect(rule.pauseBeforeFlow).toBe('none');
      expect(rule.pauseAfterRegister).toBe('none');
      expect(rule.validada).toBe(true);
    }
  });

  it('falta e cartão pedem confirmação e não travam o relógio', () => {
    expect(getMatchClockEventRule('foul')).toMatchObject({
      pauseBeforeFlow: 'none',
      pauseAfterRegister: 'none',
      exigeConfirmacao: true,
    });
    expect(getMatchClockEventRule('card')).toMatchObject({
      pauseBeforeFlow: 'none',
      pauseAfterRegister: 'none',
      exigeConfirmacao: true,
    });
  });

  it('gol e pênalti pausam no fluxo e de novo depois de gravar', () => {
    for (const type of ['goal', 'penalty'] as const) {
      expect(getMatchClockEventRule(type)).toMatchObject({
        pauseBeforeFlow: 'manual',
        pauseAfterRegister: 'event',
        exigeConfirmacao: true,
      });
    }
  });

  it('tiro livre pausa só no fluxo multi-step e libera o relógio depois de gravar', () => {
    const rule = getMatchClockEventRule('freeKick');
    expect(rule.pauseBeforeFlow).toBe('manual');
    expect(rule.pauseAfterRegister).toBe('none');
    expect(rule.exigeConfirmacao).toBe(true);
    expect(rule.observacao).toMatch(/não fica travado/);
  });
});
