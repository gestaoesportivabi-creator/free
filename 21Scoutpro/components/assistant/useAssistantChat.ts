import { useCallback, useEffect, useRef, useState } from 'react';
import type { AssistantChatMessage, StreamingPhase } from '../../services/assistantChatApi';
import { AssistantRequestError, streamWebAssistantChat } from '../../services/assistantChatApi';
import {
  assistantAvailabilityFromHttp,
  type AssistantAvailability,
} from '../../utils/assistantAvailability';
import {
  loadAssistantChatHistory,
  saveAssistantChatHistory,
} from '../../utils/assistantChatStorage';
import { containsYouTubeUrl, normalizeMessageYoutubeUrls } from '../../utils/youtubeDetect';

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const WELCOME_STAFF =
  'Olá! Mostre o menu de boas-vindas STAFF com YouTube Scout PRO (ultimo jogo, elenco, adversarios).';
const WELCOME_ADMIN =
  'Olá! Mostre o menu de boas-vindas ADMINISTRADOR (plataforma, usuarios, tenants, assistente, YouTube Scout). NAO use menu de tecnico.';

export function useAssistantChat(options?: { isAdmin?: boolean; userId?: string | null }) {
  const userId = options?.userId ?? null;
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamingPhase, setStreamingPhase] = useState<StreamingPhase>('idle');
  const [streamingHint, setStreamingHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<Exclude<AssistantAvailability, 'offline'>>('online');
  const abortRef = useRef<AbortController | null>(null);
  const welcomeAttemptRef = useRef(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    if (!userId) {
      setHistoryLoaded(false);
      return;
    }
    const saved = loadAssistantChatHistory(userId);
    setMessages(saved);
    welcomeAttemptRef.current = saved.length > 0;
    setHistoryLoaded(true);
  }, [userId]);

  useEffect(() => {
    if (!userId || !historyLoaded || streaming) return;
    saveAssistantChatHistory(userId, messages);
  }, [userId, messages, historyLoaded, streaming]);

  const runStream = useCallback(
    async (
      history: { role: 'user' | 'assistant'; content: string }[],
      assistantId: string,
      hint?: string | null
    ) => {
      setStreamingHint(hint ?? null);
      setStreamingPhase('thinking');
      let gotDelta = false;

      abortRef.current?.abort();
      abortRef.current = new AbortController();

      try {
        await streamWebAssistantChat(
          history,
          (delta) => {
            if (!gotDelta) {
              gotDelta = true;
              setStreamingPhase('streaming');
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + delta } : m
              )
            );
          },
          abortRef.current.signal
        );
        setAvailability('online');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao enviar mensagem';
        const status = err instanceof AssistantRequestError ? err.status : 0;
        const next = assistantAvailabilityFromHttp(status);
        if (next === 'unavailable' || next === 'rate_limited') setAvailability(next);
        setError(msg);
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantId || m.content.length > 0)
        );
        throw err;
      } finally {
        setStreaming(false);
        setStreamingPhase('idle');
        setStreamingHint(null);
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (text: string, opts?: { silent?: boolean }) => {
      const trimmed = normalizeMessageYoutubeUrls(text.trim());
      if (!trimmed || streaming) return;

      setError(null);
      const userMsg: AssistantChatMessage = {
        id: newId(),
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      };

      const assistantId = newId();
      const visibleUser = opts?.silent ? [] : [userMsg];
      const base = messagesRef.current;
      setMessages((prev) => [
        ...prev,
        ...visibleUser,
        { id: assistantId, role: 'assistant', content: '', createdAt: Date.now() },
      ]);
      setStreaming(true);

      const history = [...base, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const hint = containsYouTubeUrl(trimmed)
        ? 'Salvando vídeo e preparando scout...'
        : 'Consultando dados no Scout21...';

      await runStream(history, assistantId, hint);
    },
    [streaming, runStream]
  );

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  const sendWelcome = useCallback(async () => {
    if (welcomeAttemptRef.current || !historyLoaded) return;
    welcomeAttemptRef.current = true;
    const trigger = options?.isAdmin ? WELCOME_ADMIN : WELCOME_STAFF;
    try {
      await sendMessageRef.current(trigger, { silent: true });
    } catch {
      /* A tentativa fica marcada. Zerar aqui fazia o efeito reenviar em loop. */
    }
  }, [options?.isAdmin, historyLoaded]);

  const clearHistory = useCallback(() => {
    setMessages([]);
    welcomeAttemptRef.current = false;
    if (userId) saveAssistantChatHistory(userId, []);
  }, [userId]);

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
    sendWelcome,
    clearHistory,
    stop,
    setError,
    acknowledgeError,
  };
}
