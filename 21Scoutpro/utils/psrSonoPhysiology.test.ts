import { describe, expect, it } from 'vitest';
import { calcularIndiceFisico } from './calcularIndiceFisico';
import { computePlayerPhysiologyForMatch } from './playerPhysiologyForMatch';

describe('PSR, sono e índice físico', () => {
  it('índice no melhor cenário fica Apto e no pior fica Alto Risco', () => {
    const best = calcularIndiceFisico(1, 1, 10, 5);
    expect(best).toMatchObject({ indice: 100, status: 'Apto' });
    const worst = calcularIndiceFisico(5, 10, 1, 1);
    expect(worst).toMatchObject({ indice: 0, status: 'Alto Risco' });
  });

  it('faixas intermediárias usam Atenção e Risco Moderado', () => {
    const attention = calcularIndiceFisico(2, 3, 8, 4);
    expect('error' in attention).toBe(false);
    if (!('error' in attention)) {
      expect(attention.indice).toBeGreaterThanOrEqual(70);
      expect(attention.indice).toBeLessThan(85);
      expect(attention.status).toBe('Atenção');
    }

    const moderate = calcularIndiceFisico(2, 5, 6, 3);
    expect('error' in moderate).toBe(false);
    if (!('error' in moderate)) {
      expect(moderate.indice).toBeGreaterThanOrEqual(50);
      expect(moderate.indice).toBeLessThan(70);
      expect(moderate.status).toBe('Risco Moderado');
    }
  });

  it('PSR fora de 1–10 e sono fora de 1–5 são recusados', () => {
    expect(calcularIndiceFisico(3, 5, 0, 3)).toEqual({
      error: 'Valor inválido para psr. Informe um número entre 1 e 10.',
    });
    expect(calcularIndiceFisico(3, 5, 11, 3)).toEqual({
      error: 'Valor inválido para psr. Informe um número entre 1 e 10.',
    });
    expect(calcularIndiceFisico(3, 5, 6, 0)).toEqual({
      error: 'Valor inválido para sono. Informe um número entre 1 e 5.',
    });
    expect(calcularIndiceFisico(3, 5, 6, 6)).toEqual({
      error: 'Valor inválido para sono. Informe um número entre 1 e 5.',
    });
  });

  it('PSR do jogo e sono do dia entram na fisiologia do atleta', () => {
    const result = computePlayerPhysiologyForMatch(
      '2026-12-14',
      ['p1', 'p2'],
      [],
      [{ id: 'jogo-1', date: '2026-12-14', opponent: 'Rival' }],
      'jogo-1',
      {
        psrJogos: { 'jogo-1': { p1: 7 } },
        pseTreinos: {},
        wellness: { '2026-12-14': { p1: { sono: 4, dor: 2 } } },
      }
    );
    expect(result.p1).toEqual({
      psrMatchDay: 7,
      pseAfterLastTraining: null,
      sleepMatchDay: 4,
      dorMuscularMatchDay: 2,
    });
    expect(result.p2).toEqual({
      psrMatchDay: null,
      pseAfterLastTraining: null,
      sleepMatchDay: null,
      dorMuscularMatchDay: null,
    });
  });

  it('sem PSR/sono no dia, usa o último valor válido até a data do jogo', () => {
    const result = computePlayerPhysiologyForMatch(
      '2026-12-14',
      ['p1'],
      [],
      [
        { id: 'jogo-old', date: '2026-12-10', opponent: 'Antes' },
        { id: 'jogo-1', date: '2026-12-14', opponent: 'Rival' },
      ],
      'jogo-1',
      {
        psrJogos: { 'jogo-old': { p1: 6 }, 'jogo-1': { p1: 99 } },
        pseTreinos: {},
        wellness: {
          '2026-12-12': { p1: { sono: 3, dor: 4 } },
          '2026-12-15': { p1: { sono: 5, dor: 1 } },
        },
      }
    );
    expect(result.p1.psrMatchDay).toBe(6);
    expect(result.p1.sleepMatchDay).toBe(3);
    expect(result.p1.dorMuscularMatchDay).toBe(4);
  });

  it('data de jogo inválida devolve nulos para cada atleta', () => {
    const result = computePlayerPhysiologyForMatch(
      'não-é-data',
      ['p1'],
      [],
      [{ id: 'jogo-1', date: '2026-12-14' }],
      'jogo-1',
      {
        psrJogos: { 'jogo-1': { p1: 8 } },
        pseTreinos: {},
        wellness: { '2026-12-14': { p1: { sono: 5 } } },
      }
    );
    expect(result.p1).toEqual({
      psrMatchDay: null,
      pseAfterLastTraining: null,
      sleepMatchDay: null,
      dorMuscularMatchDay: null,
    });
  });
});
