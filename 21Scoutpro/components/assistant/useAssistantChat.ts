import { useCallback, useEffect, useRef, useState } from 'react';
import type { AssistantChatMessage, StreamingPhase } from '../../services/assistantChatApi';
import {
  AssistantRequestError,
  askWebAssistant,
  fetchWebAssistantHistory,
  newAssistantMessageId,
  turnsToMessages,
} from '../../services/assistantChatApi';
import {
  assistantAvailabilityFromHttp,
  type AssistantAvailability,
} from '../../utils/assistantAvailability';
import {
  loadAssistantServerCache,
  saveAssistantServerCache,
} from '../../utils/assistantChatStorage';
import { normalizeMessageYoutubeUrls } from '../../utils/youtubeDetect';

export function useAssistantChat(options?: {
  isAdmin?: boolean;
  userId?: string | null;
  teamId?: string | null;
}) {
  const userId = options?.userId ?? null;
  const teamId = options?.teamId ?? null;
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamingPhase, setStreamingPhase] = useState<StreamingPhase>('idle');
  const [streamingHint, setStreamingHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<Exclude<AssistantAvailability, 'offline'>>('online');
  const abortRef = useRef<AbortController | null>(null);
  const afterRef = useRef(0);
  const sendingRef = useRef(false);

  const applyTurns = useCallback(
    (turns: Parameters<typeof turnsToMessages>[0]) => {
      const next = turnsToMessages(turns);
      setMessages(next);
      if (userId && teamId) saveAssistantServerCache(userId, teamId, next);
    },
    [userId, teamId]
  );

  const reloadHistory = useCallback(async () => {
    if (!userId || !teamId) return;
    const items: Parameters<typeof turnsToMessages>[0] = [];
    let after = 0;
    let hasMore = true;
    while (hasMore) {
      const page = await fetchWebAssistantHistory(teamId, after);
      items.push(...page.items);
      after = page.after;
      hasMore = page.hasMore && page.items.length > 0;
    }
    afterRef.current = after;
    applyTurns(items);
  }, [userId, teamId, applyTurns]);

  useEffect(() => {
    abortRef.current?.abort();
    setMessages([]);
    setHistoryLoaded(false);
    afterRef.current = 0;
    if (!userId || !teamId) return;

    const cached = loadAssistantServerCache(userId, teamId);
    if (cached.length > 0) setMessages(cached);

    let cancelled = false;
    reloadHistory()
      .catch(() => {
        /* cache local permanece; histórico oficial volta na próxima consulta */
      })
      .finally(() => {
        if (!cancelled) setHistoryLoaded(true);
      });
    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [userId, teamId, reloadHistory]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = normalizeMessageYoutubeUrls(text.trim());
      if (!trimmed || streaming || sendingRef.current || !teamId) return;

      sendingRef.current = true;
      setError(null);
      setStreaming(true);
      setStreamingPhase('thinking');
      setStreamingHint('Consultando o assistente compartilhado...');

      abortRef.current?.abort();
      abortRef.current = new AbortController();
      const messageId = newAssistantMessageId();

      try {
        await askWebAssistant(teamId, trimmed, messageId, abortRef.current.signal);
        setStreamingPhase('streaming');
        await reloadHistory();
        setAvailability('online');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao enviar mensagem';
        const status = err instanceof AssistantRequestError ? err.status : 0;
        const next = assistantAvailabilityFromHttp(status);
        if (next === 'unavailable' || next === 'rate_limited') setAvailability(next);
        setError(msg);
        try {
          await reloadHistory();
        } catch {
          /* mantém o cache */
        }
      } finally {
        sendingRef.current = false;
        setStreaming(false);
        setStreamingPhase('idle');
        setStreamingHint(null);
      }
    },
    [streaming, teamId, reloadHistory]
  );

  const acknowledgeError = useCallback(() => {
    setError(null);
    setAvailability('online');
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
    setStreamingPhase('idle');
    setStreamingHint(null);
  }, []);

  return {
    messages,
    historyLoaded,
    streaming,
    streamingPhase,
    streamingHint,
    error,
    availability,
    sendMessage,
    stop,
    setError,
    acknowledgeError,
  };
}
