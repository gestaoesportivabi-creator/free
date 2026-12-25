import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  pickUniqueJogo,
  resolveWellnessJogoId,
  type WellnessJogoLookup,
} from './wellnessJogoResolve';

const day = new Date('2026-12-14T12:00:00.000Z');

describe('resolveWellnessJogoId', () => {
  test('id que já é jogo volta direto', async () => {
    const db: WellnessJogoLookup = {
      async findJogoById(id) {
        return id === 'jogo-23' ? { id, equipeId: 'eq-1' } : null;
      },
      async findAgenda() {
        throw new Error('não deveria buscar agenda');
      },
      async findJogosOnDay() {
        return [];
      },
    };
    assert.deepEqual(await resolveWellnessJogoId('jogo-23', db), { id: 'jogo-23', equipeId: 'eq-1' });
  });

  test('id da agenda usa o jogo vinculado, em andamento ou pré-jogo', async () => {
    const db: WellnessJogoLookup = {
      async findJogoById(id) {
        return id === 'jogo-23' ? { id, equipeId: 'eq-1' } : null;
      },
      async findAgenda() {
        return { jogoId: 'jogo-23', data: day, adversario: 'Rival', equipeId: 'eq-1' };
      },
      async findJogosOnDay() {
        return [];
      },
    };
    assert.deepEqual(await resolveWellnessJogoId('agenda-14', db), { id: 'jogo-23', equipeId: 'eq-1' });
  });

  test('sem jogoId, um único jogo no dia e adversário resolve', async () => {
    const db: WellnessJogoLookup = {
      async findJogoById() {
        return null;
      },
      async findAgenda() {
        return { jogoId: null, data: day, adversario: 'Rival', equipeId: 'eq-1' };
      },
      async findJogosOnDay() {
        return [
          { id: 'jogo-pre', equipeId: 'eq-1', adversario: 'rival' },
          { id: 'jogo-outro', equipeId: 'eq-1', adversario: 'Outro' },
        ];
      },
    };
    assert.deepEqual(await resolveWellnessJogoId('agenda-15', db), { id: 'jogo-pre', equipeId: 'eq-1' });
  });

  test('dois jogos iguais no dia não são escolhidos', () => {
    const picked = pickUniqueJogo(
      [
        { id: 'a', equipeId: 'eq-1', adversario: 'Rival' },
        { id: 'b', equipeId: 'eq-1', adversario: 'Rival' },
      ],
      'Rival'
    );
    assert.equal(picked, null);
  });
});
