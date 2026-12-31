import type { AssistantChatMessage } from '../services/assistantChatApi';

const PREFIX = 'scout21-assistant-chat:';
const CACHE_PREFIX = 'scout21-assistant-cache:';
const MAX_MESSAGES = 80;

function storageKey(userId: string) {
  return `${PREFIX}${userId}`;
}

export function loadAssistantChatHistory(userId: string): AssistantChatMessage[] {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AssistantChatMessage[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m) =>
          m &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          (m.content.length > 0 || m.role === 'user')
      )
      .slice(-MAX_MESSAGES);
  } catch {
    return [];
  }
}

export function saveAssistantChatHistory(userId: string, messages: AssistantChatMessage[]): void {
  try {
    const toSave = messages
      .filter((m) => m.content.length > 0 || m.role === 'user')
      .slice(-MAX_MESSAGES);
    localStorage.setItem(storageKey(userId), JSON.stringify(toSave));
  } catch {
    /* quota / private mode */
  }
}

export function clearAssistantChatHistory(userId: string): void {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    /* ignore */
  }
}

function cacheKey(userId: string, teamId: string) {
  return `${CACHE_PREFIX}${userId}:${teamId}`;
}

const LOCAL_FALLBACK_MATCH_MS = 120_000;

function sameTurnMessage(cached: AssistantChatMessage, server: AssistantChatMessage): boolean {
  if (cached.role !== server.role || cached.content !== server.content) return false;
  if (cached.seq != null && server.seq != null && cached.seq !== server.seq) return false;
  if (cached.createdAt && server.createdAt && cached.createdAt !== server.createdAt) {
    // Cópia local sem seq pode ter relógio do cliente. Turno com seq e horário diferente é outro envio.
    if (cached.seq != null) return false;
    if (Math.abs(cached.createdAt - server.createdAt) > LOCAL_FALLBACK_MATCH_MS) return false;
  }
  return true;
}

/**
 * No preview serverless o histórico do simulador não sobrevive a reload ou a outra instância.
 * Lista vazia do servidor não substitui o cache local da conta.
 * Histórico parcial também não apaga turnos que já estavam no cache.
 */
export function resolveAssistantHistory(
  serverMessages: AssistantChatMessage[],
  cachedMessages: AssistantChatMessage[]
): AssistantChatMessage[] {
  if (serverMessages.length === 0) return cachedMessages;
  if (cachedMessages.length === 0) return serverMessages;

  const merged = [...cachedMessages];
  const used = new Set<number>();

  for (const serverMessage of serverMessages) {
    const index = merged.findIndex(
      (cached, i) => !used.has(i) && sameTurnMessage(cached, serverMessage)
    );
    if (index >= 0) {
      used.add(index);
      merged[index] = {
        ...merged[index],
        seq: serverMessage.seq ?? merged[index].seq,
        source: serverMessage.source ?? merged[index].source,
        state: serverMessage.state ?? merged[index].state,
      };
      continue;
    }
    merged.push(serverMessage);
  }

  return merged.slice(-MAX_MESSAGES);
}

/** Cache local por conta e equipe. Não apaga a conversa antiga em scout21-assistant-chat:. */
export function loadAssistantServerCache(userId: string, teamId: string): AssistantChatMessage[] {
  try {
    const raw = localStorage.getItem(cacheKey(userId, teamId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AssistantChatMessage[];
    return Array.isArray(parsed) ? parsed.slice(-MAX_MESSAGES) : [];
  } catch {
    return [];
  }
}

export function saveAssistantServerCache(
  userId: string,
  teamId: string,
  messages: AssistantChatMessage[]
): void {
  try {
    localStorage.setItem(cacheKey(userId, teamId), JSON.stringify(messages.slice(-MAX_MESSAGES)));
  } catch {
    /* quota / private mode */
  }
}
