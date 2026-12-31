import { describe, expect, it } from 'vitest';
import { matchResultLabel, matchResultTone } from './matchResultLabel';

describe('resultado da partida', () => {
  it('partida em andamento não aparece como vitória', () => {
    expect(matchResultLabel('em_andamento', 'V')).toBe('Em andamento');
    expect(matchResultTone('em_andamento', 'V')).toBe('live');
  });

  it('em andamento sem lance e sem cronômetro rodando não aparece como em andamento', () => {
    const parado = {
      status: 'em_andamento',
      postMatchEventCount: 0,
      postMatchEventLog: [],
      lineup: { clockSnapshot: { state: 'PAUSADO', isRunning: false } },
    };
    expect(matchResultLabel('em_andamento', 'E', parado)).toBe('Disponível');
    expect(matchResultTone('em_andamento', 'E', parado)).toBe('none');
  });

  it('partida encerrada mostra o resultado', () => {
    expect(matchResultLabel('encerrado', 'V')).toBe('Vitória');
    expect(matchResultLabel('encerrado', 'D')).toBe('Derrota');
    expect(matchResultLabel('encerrado', 'E')).toBe('Empate');
  });
});
