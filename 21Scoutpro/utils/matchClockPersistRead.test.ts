import { describe, expect, it } from 'vitest';
import {
  buildPersistedClockSnapshot,
  inferClockFromMatchEvents,
  mergeLineupClockSnapshot,
  normalizePersistedClockSnapshot,
  resolveRealtimeReopenClock,
} from './matchClockPersistence';

describe('leitura do cronômetro persistido', () => {
  it('normaliza snapshot válido e recusa período, estado ou tempo inválidos', () => {
    expect(
      normalizePersistedClockSnapshot({
        currentTimeSeconds: 192.9,
        period: '1T',
        state: 'PAUSADO',
        isRunning: true,
        firstHalfLocked: 0,
      })
    ).toEqual({
      currentTimeSeconds: 192,
      period: '1T',
      state: 'PAUSADO',
      isRunning: true,
      firstHalfLocked: false,
    });
    expect(normalizePersistedClockSnapshot(null)).toBeNull();
    expect(normalizePersistedClockSnapshot({ currentTimeSeconds: 'x', period: '1T', state: 'PAUSADO' })).toBeNull();
    expect(normalizePersistedClockSnapshot({ currentTimeSeconds: 10, period: '3T', state: 'PAUSADO' })).toBeNull();
    expect(normalizePersistedClockSnapshot({ currentTimeSeconds: 10, period: '1T', state: 'JOGANDO' })).toBeNull();
  });

  it('grava o relógio sempre pausado, sem inventar tempo', () => {
    expect(
      buildPersistedClockSnapshot({
        currentTimeSeconds: 88,
        period: '1T',
        state: 'PRIMEIRO_TEMPO',
        isRunning: true,
        firstHalfLocked: false,
      })
    ).toEqual({
      currentTimeSeconds: 88,
      period: '1T',
      state: 'PAUSADO',
      isRunning: false,
      firstHalfLocked: false,
    });
    expect(
      buildPersistedClockSnapshot({
        currentTimeSeconds: 0,
        period: '1T',
        state: 'PRE_JOGO',
        isRunning: false,
        firstHalfLocked: false,
      }).state
    ).toBe('PRE_JOGO');
  });

  it('sem snapshot, infere o relógio pela fita e trava o 1º tempo se já houve 2T', () => {
    expect(inferClockFromMatchEvents([], 1)).toBeNull();
    expect(
      inferClockFromMatchEvents(
        [
          { time: 40, period: '1T' },
          { time: 95, period: '1T' },
        ],
        1
      )
    ).toEqual({
      currentTimeSeconds: 95,
      period: '1T',
      state: 'PAUSADO',
      isRunning: false,
      firstHalfLocked: false,
    });
    expect(
      inferClockFromMatchEvents(
        [
          { time: 1100, period: '1T' },
          { time: 12, period: '2T' },
          { time: 48, period: '2T' },
        ],
        1
      )
    ).toEqual({
      currentTimeSeconds: 48,
      period: '2T',
      state: 'PAUSADO',
      isRunning: false,
      firstHalfLocked: true,
    });
  });

  it('save sem snapshot novo preserva o relógio; snapshot inválido não apaga o anterior', () => {
    const stored = {
      players: ['p1'],
      clockSnapshot: {
        currentTimeSeconds: 192,
        period: '1T' as const,
        state: 'PAUSADO' as const,
        isRunning: false,
        firstHalfLocked: false,
      },
    };
    const preserved = mergeLineupClockSnapshot({ players: ['p2'] }, stored);
    expect(preserved.clockSnapshot).toEqual(stored.clockSnapshot);
    expect(preserved.players).toEqual(['p2']);

    const invalid = mergeLineupClockSnapshot(
      { players: ['p3'], clockSnapshot: { currentTimeSeconds: 'nope', period: '1T', state: 'PAUSADO' } },
      stored
    );
    expect(invalid.clockSnapshot).toEqual(stored.clockSnapshot);
  });

  it('reabrir coleta prefere o snapshot, senão a fita, senão o pré-jogo', () => {
    const fromSnapshot = resolveRealtimeReopenClock({
      persistedClock: {
        currentTimeSeconds: 210,
        period: '2T',
        state: 'SEGUNDO_TEMPO',
        isRunning: true,
        firstHalfLocked: true,
      },
      events: [{ time: 9, period: '1T' }],
      hasLog: true,
      collectionPhase: 2,
      inSecondHalf: true,
      hasPossessionProgress: true,
    });
    expect(fromSnapshot.needsClockSyncFallback).toBe(false);
    expect(fromSnapshot.clock).toEqual({
      seconds: 210,
      period: '2T',
      firstHalfLocked: true,
      state: 'PAUSADO',
      isRunning: false,
    });

    const fromTape = resolveRealtimeReopenClock({
      persistedClock: null,
      events: [{ time: 33, period: '1T' }],
      hasLog: true,
      collectionPhase: 1,
      inSecondHalf: false,
      hasPossessionProgress: true,
    });
    expect(fromTape.clock.seconds).toBe(33);
    expect(fromTape.clock.state).toBe('PAUSADO');

    const fresh = resolveRealtimeReopenClock({
      persistedClock: null,
      events: [],
      hasLog: false,
      collectionPhase: 0,
      inSecondHalf: false,
      hasPossessionProgress: false,
    });
    expect(fresh).toEqual({
      needsClockSyncFallback: false,
      clock: { seconds: 0, period: '1T', firstHalfLocked: false, state: 'PRE_JOGO', isRunning: false },
    });
  });
});
