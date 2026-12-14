import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { resolveHermesChatModel } from './webAssistant.service';

describe('modelo do chat Hermes', () => {
  test('o padrão é hermes-agent, o id que o /v1/models anuncia', () => {
    assert.equal(resolveHermesChatModel(undefined), 'hermes-agent');
    assert.equal(resolveHermesChatModel(''), 'hermes-agent');
    assert.equal(resolveHermesChatModel('   '), 'hermes-agent');
  });

  test('HERMES_WEB_MODEL ainda permite voltar um modelo explícito', () => {
    assert.equal(resolveHermesChatModel(' minimax/minimax-m3 '), 'minimax/minimax-m3');
  });
});
