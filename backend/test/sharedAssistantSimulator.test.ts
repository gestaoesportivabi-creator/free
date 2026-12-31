import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  askSimulator,
  getTacticalMemoryProposal,
  listHistory,
  resetSharedAssistantStore,
  SharedAssistantDenied,
  validateQuestion,
  writeSseAnswer,
} from '../src/services/sharedAssistant.simulator';

describe('simulador do assistente compartilhado', () => {
  beforeEach(() => {
    resetSharedAssistantStore();
    delete process.env.SHARED_ASSISTANT_UNAVAILABLE;
  });

  it('grava turno app e devolve histórico crescente', () => {
    const first = askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0001',
      question: 'Por que sofremos o gol do Itajaí em 1:28:39?',
    });
    assert.equal(first.turn.state, 'done');
    assert.match(first.turn.answer ?? '', /1:28:39/);
    const page = listHistory('owner-1', 'team-1', 0);
    assert.equal(page.items.length, 1);
    assert.equal(page.items[0].source, 'app');
    assert.equal(page.after, 1);
  });

  it('repete o mesmo messageId sem duplicar turno', () => {
    askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0002',
      question: 'Qual foi o último jogo?',
    });
    const replay = askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0002',
      question: 'Qual foi o último jogo?',
    });
    assert.equal(replay.replay, true);
    assert.equal(listHistory('owner-1', 'team-1', 0).items.length, 1);
  });

  it('mesmo messageId com outro texto é Denied 403', () => {
    askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0003',
      question: 'Mostre o elenco.',
    });
    assert.throws(
      () =>
        askSimulator({
          ownerId: 'owner-1',
          teamId: 'team-1',
          messageId: 'app_msg_0003',
          question: 'Outro texto.',
        }),
      (err: unknown) => err instanceof SharedAssistantDenied && err.status === 403
    );
  });

  it('isola equipes e owners', () => {
    askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0004',
      question: 'Pergunta da equipe 1',
    });
    askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-2',
      messageId: 'app_msg_0005',
      question: 'Pergunta da equipe 2',
    });
    assert.equal(listHistory('owner-1', 'team-1', 0).items.length, 1);
    assert.equal(listHistory('owner-2', 'team-1', 0).items.length, 0);
  });

  it('SALVAR TREINO não marca agenda e tactical-memory devolve a proposta', () => {
    askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0006',
      question: 'SALVAR TREINO',
    });
    const memory = getTacticalMemoryProposal('owner-1', 'team-1');
    assert.equal(memory.treinos.length, 1);
    assert.equal(memory.treinos[0].agendado, false);
    assert.equal(memory.jogos[0].adversario, 'Itajaí');
  });

  it('pergunta com URL é recusada', () => {
    assert.throws(() => validateQuestion('veja https://exemplo.test/jogo'));
  });

  it('SSE termina com [DONE]', () => {
    const sse = writeSseAnswer('ok');
    assert.match(sse, /data: \[DONE\]/);
  });

  it('Codex indisponível grava unavailable e o histórico continua', () => {
    process.env.SHARED_ASSISTANT_UNAVAILABLE = '1';
    const result = askSimulator({
      ownerId: 'owner-1',
      teamId: 'team-1',
      messageId: 'app_msg_0007',
      question: 'Adapte o treino.',
    });
    assert.equal(result.turn.state, 'unavailable');
    assert.equal(listHistory('owner-1', 'team-1', 0).items[0].state, 'unavailable');
  });
});
