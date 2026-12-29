import type { MatchRecord } from '../types';

/** Partida ainda em coleta não tem resultado. Vitória, derrota e empate só depois do fim. */
export function matchResultLabel(
  status: MatchRecord['status'] | undefined,
  result: MatchRecord['result'] | undefined
): string {
  if (status === 'em_andamento') return 'Em andamento';
  if (result === 'V') return 'Vitória';
  if (result === 'D') return 'Derrota';
  if (result === 'E') return 'Empate';
  return 'Sem informação';
}

export function matchResultTone(
  status: MatchRecord['status'] | undefined,
  result: MatchRecord['result'] | undefined
): 'live' | 'win' | 'loss' | 'draw' | 'none' {
  if (status === 'em_andamento') return 'live';
  if (result === 'V') return 'win';
  if (result === 'D') return 'loss';
  if (result === 'E') return 'draw';
  return 'none';
}
