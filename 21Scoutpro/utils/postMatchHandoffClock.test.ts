import { describe, expect, it } from 'vitest';
import type { MatchRecord } from '../types';
import {
  analysisHandoffReady,
  consumeFinalizedMatch,
  matchForPendingAnalysis,
  markMatchesDirty,
  MATCHES_DIRTY_KEY,
  peekFinalizedMatch,
  stashFinalizedMatch,
} from './finalizedMatchHandoff';
import {
  absoluteSecondsToStored,
  canonicalizePostMatchEventClock,
  deriveHalfFromAbsoluteSeconds,
  parseGoalTimeDigits,
  parsePostMatchTimeStringToSeconds,
  postMatchEventClockToAbsoluteSeconds,
  storedToAbsoluteSeconds,
} from './matchPeriod';

function storageMock(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
}

function match(partial: Partial<MatchRecord> = {}): MatchRecord {
  return {
    id: 'jogo-21',
    date: '2026-12-14',
    opponent: 'Rival',
    result: 'V',
    goalsFor: 2,
    goalsAgainst: 1,
    playerStats: {},
    teamStats: {
      goals: 2,
      assists: 0,
      passesCorrect: 0,
      passesWrong: 0,
      shotsOnTarget: 0,
      shotsOffTarget: 0,
      tacklesWithBall: 0,
      tacklesWithoutBall: 0,
      tacklesCounterAttack: 0,
      transitionErrors: 0,
    },
    status: 'em_andamento',
    ...partial,
  };
}

describe('handoff e relógio do pós-jogo', () => {
  it('guarda a partida finalizada na mesma aba e marca a lista como suja', () => {
    const previousLocal = globalThis.localStorage;
    const previousSession = globalThis.sessionStorage;
    globalThis.localStorage = storageMock();
    globalThis.sessionStorage = storageMock();
    try {
      stashFinalizedMatch(match());
      expect(localStorage.getItem(MATCHES_DIRTY_KEY)).toBeTruthy();
      expect(peekFinalizedMatch()?.id).toBe('jogo-21');
      expect(analysisHandoffReady('jogo-21', peekFinalizedMatch())).toBe(true);
      const consumed = consumeFinalizedMatch();
      expect(consumed?.id).toBe('jogo-21');
      expect(consumed?.status).toBe('encerrado');
      expect(consumeFinalizedMatch()).toBeNull();

      stashFinalizedMatch(match({ id: '   ' }));
      expect(consumeFinalizedMatch()).toBeNull();

      sessionStorage.setItem('scout21_finalized_match_payload', '{quebrado');
      expect(consumeFinalizedMatch()).toBeNull();

      markMatchesDirty();
      expect(localStorage.getItem(MATCHES_DIRTY_KEY)).toBeTruthy();

      stashFinalizedMatch(match({ status: 'encerrado' }));
      expect(matchForPendingAnalysis('jogo-21', [], peekFinalizedMatch())?.id).toBe('jogo-21');
      expect(matchForPendingAnalysis('jogo-21', [match({ id: 'outra' })], peekFinalizedMatch())?.status).toBe('encerrado');
      expect(matchForPendingAnalysis('jogo-21', [match()], null)?.id).toBe('jogo-21');
      expect(matchForPendingAnalysis('jogo-21', [match({ status: 'disponivel', opponent: 'Velha' })], peekFinalizedMatch())?.opponent).toBe('Rival');
      expect(matchForPendingAnalysis('sumiu', [match()], peekFinalizedMatch())).toBeNull();
    } finally {
      globalThis.localStorage = previousLocal;
      globalThis.sessionStorage = previousSession;
    }
  });

  it('converte o eixo absoluto 0–39:59 nas metades 1T e 2T', () => {
    expect(deriveHalfFromAbsoluteSeconds(0)).toBe('1T');
    expect(deriveHalfFromAbsoluteSeconds(19 * 60 + 59)).toBe('1T');
    expect(deriveHalfFromAbsoluteSeconds(20 * 60)).toBe('2T');
    expect(storedToAbsoluteSeconds('1T', 75)).toBe(75);
    expect(storedToAbsoluteSeconds('2T', 45)).toBe(20 * 60 + 45);
    expect(absoluteSecondsToStored(20 * 60 + 45)).toEqual({ period: '2T', time: 45 });
    expect(absoluteSecondsToStored(99 * 60)).toEqual({ period: '2T', time: 19 * 60 + 59 });
  });

  it('lê MM:SS do log e canoniza o legado com minuto absoluto', () => {
    expect(parsePostMatchTimeStringToSeconds('05:07')).toBe(307);
    expect(parsePostMatchTimeStringToSeconds('5:07 (1T)')).toBe(307);
    expect(parsePostMatchTimeStringToSeconds('xx')).toBe(0);
    expect(postMatchEventClockToAbsoluteSeconds('21:10', '2T')).toBe(21 * 60 + 10);
    expect(canonicalizePostMatchEventClock('21:10', '1T')).toEqual({ period: '2T', time: 70 });
    expect(canonicalizePostMatchEventClock('05:07', '1T')).toEqual({ period: '1T', time: 307 });
  });

  it('dígitos do gol viram MM:SS da metade', () => {
    expect(parseGoalTimeDigits('')).toEqual({ mm: 0, ss: 0 });
    expect(parseGoalTimeDigits('18')).toEqual({ mm: 18, ss: 0 });
    expect(parseGoalTimeDigits('185')).toEqual({ mm: 18, ss: 50 });
    expect(parseGoalTimeDigits('1856')).toEqual({ mm: 18, ss: 56 });
    expect(parseGoalTimeDigits('1899')).toEqual({ mm: 18, ss: 59 });
  });
});
