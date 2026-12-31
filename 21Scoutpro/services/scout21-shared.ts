/**
 * Adaptador do aplicativo baseado no cliente scout21-shared.ts do Codex.
 * A tela não recebe chave de IA, telefone nem acesso à VPS.
 */

export type Turn = {
  seq: number;
  source: 'app' | 'wa';
  question: string;
  answer: string | null;
  state: 'pending' | 'done' | 'unavailable' | 'cancelled';
  game_id: string | null;
  created: string;
};

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export function sharedAssistant(apiRoot: string, teamId: string, authFetch: FetchLike) {
  if (!teamId.trim()) throw Error('Selecione a equipe.');

  async function request(path: string, options: RequestInit = {}) {
    const res = await authFetch(apiRoot.replace(/\/$/, '') + '/web-assistant/' + path, {
      ...options,
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Assistente Scout21 · HTTP ' + res.status);
    return res;
  }

  return {
    async status(signal?: AbortSignal) {
      return (await (await request('status', { signal })).json()).data as {
        enabled: boolean;
        historyEnabled: boolean;
        provider: string;
      };
    },
    async history(after = 0, signal?: AbortSignal) {
      const params = new URLSearchParams({ teamId, after: String(after) });
      return (await (await request('history?' + params, { signal })).json()).data as {
        items: Turn[];
        hasMore: boolean;
        after: number;
      };
    },
    async ask(content: string, messageId: string, signal?: AbortSignal) {
      const res = await request('chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId, messageId, messages: [{ role: 'user', content }] }),
        signal,
      });
      let answer = '';
      let done = false;
      for (const line of (await res.text()).split(/\r?\n/)) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') {
          done = true;
          break;
        }
        answer += JSON.parse(data).choices?.[0]?.delta?.content ?? '';
      }
      if (!done || !answer) throw Error('Resposta incompleta. Consulte o histórico.');
      return answer;
    },
  };
}

export async function fetchTacticalMemoryProposal(
  apiRoot: string,
  teamId: string,
  authFetch: FetchLike,
  signal?: AbortSignal
) {
  if (!teamId.trim()) throw Error('Selecione a equipe.');
  const res = await authFetch(
    apiRoot.replace(/\/$/, '') + '/teams/' + encodeURIComponent(teamId) + '/tactical-memory',
    { signal, cache: 'no-store' }
  );
  if (!res.ok) throw new Error('Assistente Scout21 · HTTP ' + res.status);
  const json = await res.json();
  return {
    proposta: res.headers.get('X-Scout21-Tactical-Memory') === 'proposta-aplicativo',
    data: json.data as { jogos: unknown[]; treinos: unknown[] },
  };
}
