/**
 * Web Assistant API client (dashboard chat)
 * Usa o adaptador scout21-shared. Sem Hermes.
 */

import { getApiUrl } from '../config';
import { sharedAssistant, type Turn } from './scout21-shared';

export type AssistantChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  seq?: number;
  source?: 'app' | 'wa';
  state?: Turn['state'];
};

export type WebAssistantStatus = {
  userId: string;
  enabled: boolean;
  historyEnabled?: boolean;
  provider?: string;
  userName: string;
  role: string;
  userType: 'staff' | 'athlete';
  equipeCount: number;
  youtubeScoutEnabled?: boolean;
  videoCount?: number;
  lastMatch?: {
    opponent: string;
    date: string;
    result: string | null;
    videoUrl: string | null;
  } | null;
};

export type StreamingPhase = 'idle' | 'thinking' | 'streaming';

export class AssistantRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AssistantRequestError';
    this.status = status;
  }
}

async function authHeaders(): Promise<HeadersInit> {
  const token = localStorage.getItem('token') || '';
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = {
    ...(await authHeaders()),
    ...(init.headers ?? {}),
  };
  return fetch(url, { ...init, headers });
}

export function turnsToMessages(turns: Turn[]): AssistantChatMessage[] {
  const messages: AssistantChatMessage[] = [];
  for (const turn of turns) {
    const createdAt = Date.parse(turn.created) || Date.now();
    messages.push({
      id: `turn-${turn.seq}-q`,
      role: 'user',
      content: turn.question,
      createdAt,
      seq: turn.seq,
      source: turn.source,
      state: turn.state,
    });
    if (turn.state === 'pending') {
      messages.push({
        id: `turn-${turn.seq}-a`,
        role: 'assistant',
        content: 'Resposta em andamento.',
        createdAt,
        seq: turn.seq,
        source: turn.source,
        state: turn.state,
      });
      continue;
    }
    if (turn.answer) {
      messages.push({
        id: `turn-${turn.seq}-a`,
        role: 'assistant',
        content: turn.answer,
        createdAt,
        seq: turn.seq,
        source: turn.source,
        state: turn.state,
      });
    }
  }
  return messages;
}

export async function fetchWebAssistantStatus(): Promise<WebAssistantStatus | null> {
  try {
    const res = await authFetch(`${getApiUrl()}/web-assistant/status`);
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchWebAssistantHistory(teamId: string, after = 0): Promise<{
  items: Turn[];
  after: number;
  hasMore: boolean;
}> {
  const chat = sharedAssistant(getApiUrl(), teamId, authFetch);
  return chat.history(after);
}

export async function askWebAssistant(
  teamId: string,
  content: string,
  messageId: string,
  signal?: AbortSignal
): Promise<string> {
  try {
    const chat = sharedAssistant(getApiUrl(), teamId, authFetch);
    return await chat.ask(content, messageId, signal);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Não foi possível falar com o assistente.';
    const match = message.match(/HTTP (\d+)/);
    throw new AssistantRequestError(match ? Number(match[1]) : 0, message);
  }
}

export function newAssistantMessageId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `app_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
