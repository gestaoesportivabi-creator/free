import { describe, expect, it } from 'vitest';
import { isMatchAnalysisPath, matchAnalysisPath, matchIdFromAnalysisPath } from './matchAnalysisRoute';

describe('rota da análise da partida', () => {
  it('monta e lê o id da partida finalizada', () => {
    expect(matchAnalysisPath('jogo-final')).toBe('/dashboard/partida/jogo-final');
    expect(matchIdFromAnalysisPath('/dashboard/partida/jogo-final')).toBe('jogo-final');
    expect(matchIdFromAnalysisPath('/dashboard/partida/jogo-final/')).toBe('jogo-final');
    expect(isMatchAnalysisPath('/dashboard')).toBe(false);
    expect(matchIdFromAnalysisPath('/dashboard/assistente')).toBeNull();
  });
});
