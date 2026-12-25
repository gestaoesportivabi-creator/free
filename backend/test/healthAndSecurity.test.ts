import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import express from 'express';
import cors from 'cors';
import { healthHandler } from '../src/http/health';
import { apiHelmet } from '../src/config/security';
import { corsEnvFromProcess, isCorsOriginAllowed } from '../src/config/corsOrigins';

async function withServer(
  app: express.Express,
  run: (base: string) => Promise<void>,
): Promise<void> {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('porta efémera indisponível');
  }
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

describe('GET /api/health', () => {
  test('é público e não exige Authorization', async () => {
    const app = express();
    app.use(apiHelmet);
    app.get('/api/health', healthHandler);
    app.get('/health', healthHandler);

    await withServer(app, async (base) => {
      const res = await fetch(`${base}/api/health`);
      assert.equal(res.status, 200);
      const body = (await res.json()) as { success: boolean; status: string; service: string };
      assert.equal(body.success, true);
      assert.equal(body.status, 'ok');
      assert.equal(body.service, 'scout21-api');
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('x-frame-options'), 'DENY');
      assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
      const csp = res.headers.get('content-security-policy') || '';
      assert.match(csp, /default-src 'none'/);
      assert.match(csp, /frame-ancestors 'none'/);
    });
  });
});

describe('CORS da API', () => {
  test('reflete só origem permitida e recusa origem estranha', async () => {
    const app = express();
    const allowedOrigin = 'https://app.example.test';
    const cfg = corsEnvFromProcess({
      NODE_ENV: 'production',
      CORS_ORIGIN: allowedOrigin,
      FRONTEND_URL: allowedOrigin,
    });
    app.use(
      cors({
        origin: (origin, callback) => {
          callback(null, isCorsOriginAllowed(origin, cfg));
        },
        credentials: true,
      }),
    );
    app.get('/api/health', healthHandler);

    await withServer(app, async (base) => {
      const allowed = await fetch(`${base}/api/health`, {
        headers: { Origin: allowedOrigin },
      });
      assert.equal(allowed.status, 200);
      assert.equal(allowed.headers.get('access-control-allow-origin'), allowedOrigin);

      const denied = await fetch(`${base}/api/health`, {
        headers: { Origin: 'https://evil.example' },
      });
      assert.equal(denied.status, 200);
      assert.equal(denied.headers.get('access-control-allow-origin'), null);
    });
  });
});
