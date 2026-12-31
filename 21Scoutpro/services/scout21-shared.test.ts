/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi } from 'vitest';
import { fetchTacticalMemoryProposal, sharedAssistant } from './scout21-shared';

describe('adaptador scout21-shared', () => {
  it('status, history e ask seguem o contrato do cliente Codex', async () => {
    const authFetch = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/web-assistant/status')) {
        return new Response(JSON.stringify({ data: { enabled: true, historyEnabled: true, provider: 'codex' } }), {
          status: 200,
        });
      }
      if (url.includes('/web-assistant/history?')) {
        return new Response(
          JSON.stringify({
            data: {
              items: [
                {
                  seq: 1,
                  source: 'wa',
                  question: 'Por que sofremos o gol do Itajaí em 1:28:39?',
                  answer: 'Perda no corredor central.',
                  state: 'done',
                  game_id: null,
                  created: '2026-11-23T18:00:00.000Z',
                },
              ],
              hasMore: false,
              after: 1,
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/web-assistant/chat/stream')) {
        const body = JSON.parse(String(init.body));
        expect(body.teamId).toBe('team-1');
        expect(body.messageId).toBe('app_msg_0001');
        return new Response('data: {"choices":[{"delta":{"content":"Resposta simulada."}}]}\n\ndata: [DONE]\n\n', {
          status: 200,
        });
      }
      return new Response('missing', { status: 404 });
    });

    const chat = sharedAssistant('/api', 'team-1', authFetch);
    await expect(chat.status()).resolves.toEqual({
      enabled: true,
      historyEnabled: true,
      provider: 'codex',
    });
    const page = await chat.history(0);
    expect(page.items[0].source).toBe('wa');
    await expect(chat.ask('Adapte o treino.', 'app_msg_0001')).resolves.toBe('Resposta simulada.');
  });

  it('tactical-memory lê o cabeçalho de proposta do aplicativo', async () => {
    const authFetch = vi.fn(async () => {
      return new Response(JSON.stringify({ success: true, data: { jogos: [], treinos: [] } }), {
        status: 200,
        headers: { 'X-Scout21-Tactical-Memory': 'proposta-aplicativo' },
      });
    });
    const memory = await fetchTacticalMemoryProposal('/api', 'team-1', authFetch);
    expect(memory.proposta).toBe(true);
  });
});
