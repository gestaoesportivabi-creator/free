/**
 * @vitest-environment happy-dom
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
  clearAssistantChatHistory,
  loadAssistantChatHistory,
  loadAssistantServerCache,
  saveAssistantChatHistory,
  resolveAssistantHistory,
  saveAssistantServerCache,
} from './assistantChatStorage';

describe('assistente — histórico local por usuário', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('grava e lê só mensagens válidas do próprio userId', () => {
    saveAssistantChatHistory('u-1', [
      { id: '1', role: 'user', content: 'oi', createdAt: 1 },
      { id: '2', role: 'assistant', content: 'olá', createdAt: 2 },
    ]);
    saveAssistantChatHistory('u-2', [{ id: '9', role: 'user', content: 'outro', createdAt: 9 }]);

    expect(loadAssistantChatHistory('u-1').map((m) => m.content)).toEqual(['oi', 'olá']);
    expect(loadAssistantChatHistory('u-2').map((m) => m.content)).toEqual(['outro']);
  });

  it('JSON quebrado ou lista inválida devolve histórico vazio', () => {
    localStorage.setItem('scout21-assistant-chat:u-1', '{nao-json');
    expect(loadAssistantChatHistory('u-1')).toEqual([]);

    localStorage.setItem('scout21-assistant-chat:u-1', JSON.stringify({ nope: true }));
    expect(loadAssistantChatHistory('u-1')).toEqual([]);
  });

  it('clear apaga só o histórico daquele usuário', () => {
    saveAssistantChatHistory('u-1', [{ id: '1', role: 'user', content: 'oi', createdAt: 1 }]);
    saveAssistantChatHistory('u-2', [{ id: '2', role: 'user', content: 'fica', createdAt: 2 }]);
    clearAssistantChatHistory('u-1');
    expect(loadAssistantChatHistory('u-1')).toEqual([]);
    expect(loadAssistantChatHistory('u-2')).toHaveLength(1);
  });

  it('não guarda mais de 80 mensagens', () => {
    const many = Array.from({ length: 90 }, (_, i) => ({
      id: String(i),
      role: 'user' as const,
      content: `m${i}`,
      createdAt: i,
    }));
    saveAssistantChatHistory('u-1', many);
    const loaded = loadAssistantChatHistory('u-1');
    expect(loaded).toHaveLength(80);
    expect(loaded[0].content).toBe('m10');
    expect(loaded[79].content).toBe('m89');
  });

  it('cache do servidor não apaga a conversa antiga do navegador', () => {
    saveAssistantChatHistory('u-1', [{ id: 'old', role: 'user', content: 'conversa antiga', createdAt: 1 }]);
    saveAssistantServerCache('u-1', 'team-1', [{ id: 'new', role: 'user', content: 'turno oficial', createdAt: 2 }]);
    expect(loadAssistantChatHistory('u-1').map((m) => m.content)).toEqual(['conversa antiga']);
    expect(loadAssistantServerCache('u-1', 'team-1').map((m) => m.content)).toEqual(['turno oficial']);
  });

  it('histórico vazio do servidor não apaga o cache da conta', () => {
    const cached = [{ id: 'c1', role: 'user' as const, content: 'fica no cache', createdAt: 1 }];
    expect(resolveAssistantHistory([], cached).map((m) => m.content)).toEqual(['fica no cache']);
    expect(
      resolveAssistantHistory(
        [{ id: 's1', role: 'assistant', content: 'veio do servidor', createdAt: 2 }],
        cached
      ).map((m) => m.content)
    ).toEqual(['veio do servidor']);
  });
});
