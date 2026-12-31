import { describe, expect, it } from 'vitest';
import { ClockService, getEventStamp } from '../services/clockService';
import {
  HALF_RELATIVE_LAST_SECOND_1T,
  HALF_RELATIVE_LAST_SECOND_2T,
  MATCH_ABSOLUTE_MAX_SECONDS,
} from './matchPeriod';

describe('início da coleta e cronômetro', () => {
  it('começa em PRE_JOGO parado e o apito entra no 1º tempo', () => {
    const clock = new ClockService('realtime');
    expect(clock.getSnapshot()).toEqual({
      mode: 'realtime',
      state: 'PRE_JOGO',
      period: '1T',
      currentTimeSeconds: 0,
      isRunning: false,
      firstHalfLocked: false,
    });
    expect(clock.formatTime()).toBe('00:00');

    const started = clock.start();
    expect(started.state).toBe('PRIMEIRO_TEMPO');
    expect(started.isRunning).toBe(true);
    expect(started.period).toBe('1T');
    expect(clock.tick().currentTimeSeconds).toBe(1);
    expect(clock.formatTime()).toBe('00:01');
  });

  it('pausado não anda; retomar volta ao tempo da metade', () => {
    const clock = new ClockService('realtime');
    clock.start();
    clock.tick(12);
    const paused = clock.pause();
    expect(paused.state).toBe('PAUSADO');
    expect(paused.isRunning).toBe(false);
    expect(clock.tick(5).currentTimeSeconds).toBe(12);

    const resumed = clock.resume();
    expect(resumed.state).toBe('PRIMEIRO_TEMPO');
    expect(resumed.isRunning).toBe(true);
    expect(clock.tick().currentTimeSeconds).toBe(13);
  });

  it('intervalo trava o relógio e o 2º tempo recomeça em 00:00 relativo', () => {
    const clock = new ClockService('realtime');
    clock.start();
    clock.tick(90);
    clock.enterInterval();
    expect(clock.getSnapshot().state).toBe('INTERVALO');
    expect(clock.getSnapshot().isRunning).toBe(false);
    expect(clock.tick(8).currentTimeSeconds).toBe(90);

    const second = clock.startSecondHalf();
    expect(second).toMatchObject({
      state: 'SEGUNDO_TEMPO',
      period: '2T',
      currentTimeSeconds: 0,
      isRunning: false,
      firstHalfLocked: true,
    });
    clock.start();
    expect(clock.getSnapshot().state).toBe('SEGUNDO_TEMPO');
    expect(clock.tick(7).currentTimeSeconds).toBe(7);
  });

  it('o relógio ao vivo não passa de 19:59 em cada metade', () => {
    const first = new ClockService('realtime');
    first.start();
    first.syncTime(HALF_RELATIVE_LAST_SECOND_1T, { isRunning: true, state: 'PRIMEIRO_TEMPO' });
    expect(first.tick(30).currentTimeSeconds).toBe(HALF_RELATIVE_LAST_SECOND_1T);
    expect(first.formatTime()).toBe('19:59');

    const second = new ClockService('realtime');
    second.startSecondHalf();
    second.start();
    second.syncTime(HALF_RELATIVE_LAST_SECOND_2T, {
      period: '2T',
      firstHalfLocked: true,
      isRunning: true,
      state: 'SEGUNDO_TEMPO',
    });
    expect(second.tick(10).currentTimeSeconds).toBe(HALF_RELATIVE_LAST_SECOND_2T);
  });

  it('pós-jogo usa o eixo absoluto e o 2º tempo começa em 20:00', () => {
    const clock = new ClockService('postmatch');
    clock.start();
    expect(clock.getSnapshot().currentTimeSeconds).toBe(0);
    clock.tick(20 * 60);
    expect(clock.getSnapshot().period).toBe('1T');
    expect(clock.getSnapshot().currentTimeSeconds).toBe(20 * 60);

    clock.startSecondHalf();
    expect(clock.getSnapshot().currentTimeSeconds).toBe(20 * 60);
    clock.start();
    clock.tick(MATCH_ABSOLUTE_MAX_SECONDS);
    expect(clock.getSnapshot().currentTimeSeconds).toBe(MATCH_ABSOLUTE_MAX_SECONDS);
    expect(clock.formatTime(MATCH_ABSOLUTE_MAX_SECONDS)).toBe('39:59');
  });

  it('o carimbo do lance segue o modo do cronômetro', () => {
    const live = new ClockService('realtime');
    live.start();
    live.tick(75);
    expect(getEventStamp(live)).toEqual({ period: '1T', time: 75 });
    expect(getEventStamp(live, 12, '2T')).toEqual({ period: '2T', time: 12 });

    const sheet = new ClockService('postmatch');
    sheet.syncTime(20 * 60 + 45, { firstHalfLocked: true, isRunning: false });
    expect(getEventStamp(sheet)).toEqual({ period: '2T', time: 45 });
  });

  it('encerrar para o relógio e o reset volta ao pré-jogo', () => {
    const clock = new ClockService('realtime');
    clock.start();
    clock.tick(4);
    const ended = clock.end();
    expect(ended.state).toBe('ENCERRADO');
    expect(ended.isRunning).toBe(false);
    expect(clock.tick(9).currentTimeSeconds).toBe(4);

    const reset = clock.reset();
    expect(reset).toMatchObject({
      state: 'PRE_JOGO',
      period: '1T',
      currentTimeSeconds: 0,
      isRunning: false,
      firstHalfLocked: false,
    });
  });
});
