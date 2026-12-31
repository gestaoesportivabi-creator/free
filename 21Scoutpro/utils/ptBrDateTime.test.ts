import { describe, expect, it } from 'vitest';
import { isoToPtBrDate, isHour24, maskHour24, maskPtBrDate, ptBrDateToIso } from './ptBrDateTime';

describe('data pt-BR e hora 24h', () => {
  it('mostra e lê dia/mês/ano', () => {
    expect(isoToPtBrDate('2026-12-29')).toBe('29/12/2026');
    expect(ptBrDateToIso('29/12/2026')).toBe('2026-12-29');
    expect(ptBrDateToIso('31/02/2026')).toBeNull();
    expect(maskPtBrDate('29122026')).toBe('29/12/2026');
  });

  it('aceita só hora de 24 horas', () => {
    expect(isHour24('20:00')).toBe(true);
    expect(isHour24('08:05')).toBe(true);
    expect(isHour24('8:05 PM')).toBe(false);
    expect(maskHour24('2000')).toBe('20:00');
  });
});
