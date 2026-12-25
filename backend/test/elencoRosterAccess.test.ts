import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { transformPlayerToFrontend } from '../src/adapters/player.adapter';
import { normalizeAccessEmail, validateAccessPassword } from '../src/utils/athleteAccount.helper';
import { jerseyConflictMessage } from '../src/validators/jerseyNumber';
import { ValidationError } from '../src/utils/errors';

describe('elenco — acesso, camisa e adapter', () => {
  it('e-mail de acesso do atleta fica minúsculo e sem espaço', () => {
    assert.equal(normalizeAccessEmail('  Atleta@Time.COM '), 'atleta@time.com');
  });

  it('senha de acesso do atleta exige 8 caracteres', () => {
    assert.throws(() => validateAccessPassword('1234567'), ValidationError);
    assert.doesNotThrow(() => validateAccessPassword('12345678'));
  });

  it('mensagem de camisa repetida cita o número e o nome', () => {
    assert.equal(
      jerseyConflictMessage(10, '  João Silva  '),
      'Número 10 já está em uso por João Silva nesta equipe.'
    );
    assert.match(jerseyConflictMessage(7, '   '), /outro atleta/);
  });

  it('adapter do elenco manda camisa 0 quando o banco está vazio e preserva o número real', () => {
    const base = {
      id: 'p-1',
      nome: 'QA ATLETA 01',
      apelido: null,
      dataNascimento: null,
      idade: 20,
      funcaoEmQuadra: 'Ala',
      peDominante: 'Destro',
      altura: 170,
      peso: 65,
      ultimoClube: null,
      fotoUrl: null,
      maxLoadsJson: null,
      isTransferido: false,
      dataTransferencia: null,
      isAtivo: true,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    const empty = transformPlayerToFrontend({ ...base, numeroCamisa: null });
    assert.equal(empty.jerseyNumber, 0);
    assert.equal(empty.name, 'QA ATLETA 01');
    assert.equal(empty.nickname, 'QA ATLETA 01');

    const numbered = transformPlayerToFrontend({ ...base, numeroCamisa: 12 });
    assert.equal(numbered.jerseyNumber, 12);
  });
});
