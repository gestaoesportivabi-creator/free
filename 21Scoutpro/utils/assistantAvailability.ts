export type AssistantAvailability = 'online' | 'unavailable' | 'rate_limited' | 'offline';

/** 502/503 do assistente compartilhado e 429 do limite do BFF. Outros códigos não mudam o selo. */
export function assistantAvailabilityFromHttp(status: number): AssistantAvailability | null {
  if (status === 429) return 'rate_limited';
  if (status === 502 || status === 503 || status === 504) return 'unavailable';
  return null;
}

export function assistantStatusLabel(availability: AssistantAvailability): string {
  if (availability === 'offline') return 'Offline';
  if (availability === 'unavailable') return 'Indisponível';
  if (availability === 'rate_limited') return 'Limite de mensagens';
  return 'Online';
}

/**
 * A boas-vindas dispara uma vez por visita.
 * Falha de rede não zera a tentativa: o efeito que depende de `streaming`
 * reexecutava o POST e estourava o limite (429).
 */
export function shouldAutoSendWelcome(input: {
  enabled: boolean;
  offline: boolean;
  historyLoaded: boolean;
  attemptStarted: boolean;
}): boolean {
  return input.enabled && !input.offline && input.historyLoaded && !input.attemptStarted;
}
