import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { AssistantWelcome } from './AssistantWelcome';
import { AssistantMessageList } from './AssistantMessageList';
import { AssistantQuickActions } from './AssistantQuickActions';
import { AssistantInputBar } from './AssistantInputBar';
import { useAssistantChat } from './useAssistantChat';
import {
  fetchWebAssistantStatus,
  type WebAssistantStatus,
} from '../../services/assistantChatApi';
import { teamsApi } from '../../services/api';
import {
  assistantStatusLabel,
  type AssistantAvailability,
} from '../../utils/assistantAvailability';

interface AssistantChatPageProps {
  onBack: () => void;
  teams?: Array<{ id: string; name?: string; nome?: string }>;
}

const EMPTY_TEAMS: Array<{ id: string; name?: string; nome?: string }> = [];

export const AssistantChatPage: React.FC<AssistantChatPageProps> = ({ onBack, teams }) => {
  const incomingTeams = teams ?? EMPTY_TEAMS;
  const [status, setStatus] = useState<WebAssistantStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [availableTeams, setAvailableTeams] = useState(incomingTeams);
  const [teamId, setTeamId] = useState(incomingTeams[0]?.id ?? '');

  const isAdmin = status?.role === 'ADMINISTRADOR';

  useEffect(() => {
    if (incomingTeams.length > 0) {
      setAvailableTeams(incomingTeams);
      return;
    }
    let cancelled = false;
    teamsApi
      .getAll()
      .then((list) => {
        if (cancelled) return;
        const next = Array.isArray(list) ? list : [];
        setAvailableTeams(next);
      })
      .catch(() => {
        if (!cancelled) setAvailableTeams([]);
      });
    return () => {
      cancelled = true;
    };
  }, [incomingTeams]);

  useEffect(() => {
    if (!teamId && availableTeams[0]?.id) setTeamId(availableTeams[0].id);
  }, [teamId, availableTeams]);

  const {
    messages,
    historyLoaded,
    streaming,
    streamingPhase,
    streamingHint,
    error,
    availability,
    sendMessage,
    acknowledgeError,
  } = useAssistantChat({ isAdmin, userId: status?.userId ?? null, teamId: teamId || null });

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  useEffect(() => {
    let cancelled = false;
    fetchWebAssistantStatus().then((s) => {
      if (!cancelled) {
        setStatus(s);
        setStatusLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distance < 120;
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !stickToBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, streaming, streamingPhase, streamingHint]);

  const isAthlete = status?.userType === 'athlete';
  const assistantEnabled = status?.enabled !== false;
  const hasUserMessages = messages.some((m) => m.role === 'user');
  const shownAvailability: AssistantAvailability = offline
    ? 'offline'
    : availability === 'rate_limited'
      ? 'rate_limited'
      : availability === 'unavailable' || (!statusLoading && status?.enabled === false)
        ? 'unavailable'
        : 'online';
  const inputDisabled = streaming || shownAvailability !== 'online' || !teamId;
  const statusLabel = assistantStatusLabel(shownAvailability);

  return (
    <div className="assistant-shell platform-font flex flex-col bg-black text-zinc-100 overflow-hidden">
      <header className="assistant-safe-top sticky top-0 z-10 flex items-center gap-3 h-14 px-3 sm:px-4 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center -ml-1 text-zinc-400 hover:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00f0ff]/50"
          aria-label="Voltar"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold text-white truncate">Assistente Scout21</h1>
          <p className="text-xs text-zinc-500 flex items-center gap-1.5">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                shownAvailability === 'online'
                  ? 'bg-emerald-500'
                  : shownAvailability === 'rate_limited'
                    ? 'bg-amber-500'
                    : 'bg-zinc-600'
              }`}
              aria-hidden="true"
            />
            {statusLabel}
          </p>
        </div>
      </header>

      {offline && (
        <div className="shrink-0 flex items-center gap-2 px-4 py-2 bg-amber-950/40 border-b border-amber-900/50 text-amber-200 text-sm">
          <WifiOff size={16} className="shrink-0" />
          Sem conexão. Verifique a internet e tente novamente.
        </div>
      )}

      {availableTeams.length > 1 && (
        <div className="shrink-0 px-4 py-2 border-b border-zinc-800 bg-zinc-950">
          <label className="text-xs text-zinc-500 block mb-1" htmlFor="assistant-team">
            Equipe da conversa
          </label>
          <select
            id="assistant-team"
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="w-full min-h-[44px] rounded-lg bg-zinc-900 border border-zinc-700 px-3 text-sm"
          >
            {availableTeams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name || team.nome || team.id}
              </option>
            ))}
          </select>
        </div>
      )}

      {!teamId && (
        <div className="shrink-0 px-4 py-3 bg-zinc-900/80 border-b border-zinc-800 text-sm text-zinc-400">
          Selecione a equipe para abrir a conversa compartilhada.
        </div>
      )}

      {!statusLoading && status && !assistantEnabled && shownAvailability === 'unavailable' && (
        <div className="shrink-0 px-4 py-3 bg-zinc-900/80 border-b border-zinc-800 text-sm text-zinc-400">
          O assistente está indisponível no momento. O histórico continua acessível quando a equipe estiver selecionada.
        </div>
      )}

      {shownAvailability === 'unavailable' && assistantEnabled && (
        <div className="shrink-0 px-4 py-3 bg-zinc-900/80 border-b border-zinc-800 text-sm text-zinc-300">
          Assistente temporariamente indisponível. O campo fica bloqueado até você tentar de novo.
        </div>
      )}

      {shownAvailability === 'rate_limited' && (
        <div className="shrink-0 px-4 py-3 bg-amber-950/40 border-b border-amber-900/50 text-sm text-amber-100">
          Muitas mensagens em pouco tempo. Aguarde um minuto e toque em Tentar novamente.
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 sm:px-4 py-4 custom-scrollbar"
      >
        {!hasUserMessages && !streaming && historyLoaded && (
          <div className="pb-4">
            <AssistantWelcome status={status} loading={statusLoading} onSuggest={sendMessage} />
          </div>
        )}
        <AssistantMessageList
          messages={messages}
          streaming={streaming}
          streamingPhase={streamingPhase}
          streamingHint={streamingHint}
        />
        <div className="h-2" aria-hidden="true" />
      </div>

      {error && (
        <div className="shrink-0 px-4 py-2 flex items-center justify-between gap-3 bg-red-950/40 border-t border-red-900/50 text-sm text-red-200">
          <span className="min-w-0 truncate">{error}</span>
          <button
            type="button"
            onClick={acknowledgeError}
            className="shrink-0 min-h-[44px] px-3 text-[#00f0ff] hover:text-white"
          >
            Tentar novamente
          </button>
        </div>
      )}

      <AssistantQuickActions
        isAthlete={isAthlete}
        isAdmin={isAdmin}
        disabled={inputDisabled}
        onSelect={sendMessage}
      />

      <AssistantInputBar disabled={inputDisabled} onSend={sendMessage} />
    </div>
  );
};
