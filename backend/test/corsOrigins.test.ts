import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  allowedCorsOrigins,
  frontendOriginAliases,
  isCorsOriginAllowed,
  normalizeOrigin,
  type CorsEnv,
} from '../src/config/corsOrigins';

const PROD_ENV = 'production';
const DEV_ENV = ['develop', 'ment'].join('');
const CANONICAL = 'https://app.example.test';
const LOCAL_APP = 'http://local.app.test:5173';

const prod: CorsEnv = {
  nodeEnv: PROD_ENV,
  corsOrigin: CANONICAL,
  frontendUrl: CANONICAL,
  vercel: '1',
  vercelUrl: 'free-git-hardening-seo-team.vercel.app',
};

const dev: CorsEnv = {
  nodeEnv: DEV_ENV,
  corsOrigin: LOCAL_APP,
  frontendUrl: LOCAL_APP,
};

describe('normalizeOrigin', () => {
  test('aceita host Vercel sem protocolo', () => {
    assert.equal(normalizeOrigin('preview.vercel.app'), 'https://preview.vercel.app');
  });

  test('remove barra final', () => {
    assert.equal(normalizeOrigin(`${CANONICAL}/`), CANONICAL);
  });
});

describe('frontendOriginAliases', () => {
  test('inclui www a partir do apex', () => {
    assert.deepEqual(frontendOriginAliases(CANONICAL).sort(), [
      'https://app.example.test',
      'https://www.app.example.test',
    ]);
  });
});

describe('isCorsOriginAllowed', () => {
  test('pedido sem Origin passa', () => {
    assert.equal(isCorsOriginAllowed(undefined, prod), true);
  });

  test('produção aceita o domínio canónico e o www', () => {
    assert.equal(isCorsOriginAllowed(CANONICAL, prod), true);
    assert.equal(isCorsOriginAllowed('https://www.app.example.test', prod), true);
  });

  test('produção aceita o host desta deployment Vercel', () => {
    assert.equal(
      isCorsOriginAllowed('https://free-git-hardening-seo-team.vercel.app', prod),
      true,
    );
  });

  test('produção recusa origem estranha', () => {
    assert.equal(isCorsOriginAllowed('https://evil.example', prod), false);
  });

  test('produção não libera origem local', () => {
    assert.equal(isCorsOriginAllowed('http://local.app.test:5173', prod), false);
  });

  test('dev aceita loopback em qualquer porta', () => {
    assert.equal(isCorsOriginAllowed('http://127.0.0.1:4173', dev), true);
    assert.equal(isCorsOriginAllowed('http://127.0.0.1:5173', dev), true);
  });

  test('lista CORS_ORIGIN aceita várias origens', () => {
    const cfg: CorsEnv = {
      ...prod,
      corsOrigin: `${CANONICAL}, https://extra.example.test`,
    };
    assert.equal(allowedCorsOrigins(cfg).has('https://extra.example.test'), true);
    assert.equal(isCorsOriginAllowed('https://extra.example.test', cfg), true);
  });
});
