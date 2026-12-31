import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

describe('vercel.json da SPA', () => {
  test('declara CSP, frame, nosniff e referrer', () => {
    const here = fileURLToPath(new URL('.', import.meta.url));
    const raw = readFileSync(resolve(here, '../../vercel.json'), 'utf8');
    const cfg = JSON.parse(raw) as {
      headers?: Array<{ headers: Array<{ key: string; value: string }> }>;
      rewrites?: Array<{ source: string; destination: string }>;
    };
    const keys = new Set((cfg.headers ?? []).flatMap((block) => block.headers.map((h) => h.key)));
    assert.equal(keys.has('Content-Security-Policy'), true);
    assert.equal(keys.has('X-Frame-Options'), true);
    assert.equal(keys.has('X-Content-Type-Options'), true);
    assert.equal(keys.has('Referrer-Policy'), true);
    const csp = (cfg.headers ?? [])
      .flatMap((block) => block.headers)
      .find((h) => h.key === 'Content-Security-Policy')?.value;
    assert.ok(csp?.includes("frame-ancestors 'self'"));
    assert.ok(csp?.includes('https://cdn.tailwindcss.com'));
    assert.ok(csp?.includes('https://vercel.live'));
    const healthRewrite = (cfg.rewrites ?? []).some(
      (r) => r.source === '/health' && r.destination === '/api/index.ts',
    );
    assert.equal(healthRewrite, true);
  });
});
