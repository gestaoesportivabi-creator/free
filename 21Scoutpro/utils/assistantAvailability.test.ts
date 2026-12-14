import { describe, expect, it } from 'vitest';
import {
  assistantAvailabilityFromHttp,
  assistantStatusLabel,
  shouldAutoSendWelcome,
} from './assistantAvailability';

describe('status do assistente', () => {
  it('502 e 503 ficam indisponíveis; 429 fica no limite', () => {
    expect(assistantAvailabilityFromHttp(502)).toBe('unavailable');
    expect(assistantAvailabilityFromHttp(503)).toBe('unavailable');
    expect(assistantAvailabilityFromHttp(504)).toBe('unavailable');
    expect(assistantAvailabilityFromHttp(429)).toBe('rate_limited');
    expect(assistantAvailabilityFromHttp(500)).toBeNull();
    expect(assistantStatusLabel('unavailable')).toBe('Indisponível');
    expect(assistantStatusLabel('rate_limited')).toBe('Limite de mensagens');
    expect(assistantStatusLabel('online')).toBe('Online');
  });

  it('a boas-vindas não repete depois da primeira tentativa, mesmo se o POST falhou', () => {
    const ready = { enabled: true, offline: false, historyLoaded: true, attemptStarted: false };
    expect(shouldAutoSendWelcome(ready)).toBe(true);
    expect(shouldAutoSendWelcome({ ...ready, attemptStarted: true })).toBe(false);
    expect(shouldAutoSendWelcome({ ...ready, offline: true })).toBe(false);
    expect(shouldAutoSendWelcome({ ...ready, enabled: false })).toBe(false);
    expect(shouldAutoSendWelcome({ ...ready, historyLoaded: false })).toBe(false);
  });
});
