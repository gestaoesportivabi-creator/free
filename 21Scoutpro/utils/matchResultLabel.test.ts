import { describe, expect, it } from 'vitest';
import { matchResultLabel, matchResultTone } from './matchResultLabel';

describe('resultado da partida', () => {
  it('partida em andamento não aparece como vitória', () => {
    expect(matchResultLabel('em_andamento', 'V')).toBe('Em andamento');
    expect(matchResultTone('em_andamento', 'V')).toBe('live');
  });

  it('partida encerrada mostra o resultado', () => {
    expect(matchResultLabel('encerrado', 'V')).toBe('Vitória');
    expect(matchResultLabel('encerrado', 'D')).toBe('Derrota');
    expect(matchResultLabel('encerrado', 'E')).toBe('Empate');
  });
});
