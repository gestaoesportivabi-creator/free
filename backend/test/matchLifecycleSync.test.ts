import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

test('backend e shared usam o mesmo contrato de ciclo de vida', () => {
  const shared = readFileSync(resolve(__dirname, '../../shared/matchLifecycle.ts'), 'utf8');
  const backend = readFileSync(resolve(__dirname, '../src/shared/matchLifecycle.ts'), 'utf8');
  assert.equal(backend, shared);
});
