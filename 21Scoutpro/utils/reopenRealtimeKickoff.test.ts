import { describe, expect, it } from 'vitest';
import {
  fixtureKey,
  normalizeKickoffTime,
  resolveRealtimeOpenTarget,
} from './reopenRealtimeCollection';
import { isPersistedServerMatchId } from './matchIds';

describe('coleta ao vivo — chave da partida e horário', () => {
  it('fixtureKey junta dia e adversário sem diferenciar maiúsculas', () => {
    expect(fixtureKey('2026-10-25T20:00:00', '  Rival QA ')).toBe('2026-10-25_rival qa');
    expect(fixtureKey('', 'Rival')).toBe('');
    expect(fixtureKey('2026-10-25', '')).toBe('');
  });

  it('normalizeKickoffTime aceita H:MM e recusa hora impossível', () => {
    expect(normalizeKickoffTime('9:05')).toBe('09:05');
    expect(normalizeKickoffTime('20:00')).toBe('20:00');
    expect(normalizeKickoffTime('24:00')).toBe('');
    expect(normalizeKickoffTime('20:60')).toBe('');
    expect(normalizeKickoffTime('noite')).toBe('');
    expect(normalizeKickoffTime(undefined)).toBe('');
  });

  it('id de agenda sched- não é jogo persistido', () => {
    expect(isPersistedServerMatchId('sched-12')).toBe(false);
    expect(isPersistedServerMatchId('temp-1')).toBe(false);
    expect(isPersistedServerMatchId('jogo-1')).toBe(true);
  });

  it('abrir pelo id da agenda reaproveita a coleta já gravada do mesmo jogo', () => {
    const collected = {
      id: 'jogo-1',
      date: '2026-10-25',
      opponent: 'Rival QA',
      time: '20:00',
      status: 'encerrado' as const,
      postMatchEventCount: 12,
      lineup: { clockSnapshot: { currentTimeSeconds: 1200 }, selectedPlayerIds: ['1', '2', '3', '4', '5'] },
    };
    const target = resolveRealtimeOpenTarget({
      requestedId: 'sched-agenda-1',
      fetched: null,
      catalog: [collected],
      fixture: { date: '2026-10-25', opponent: 'Rival QA', time: '20:00', jogoId: 'jogo-1' },
    });
    expect(target.match?.id).toBe('jogo-1');
    expect(target.ignoredForeignId).toBe(true);
  });
});
