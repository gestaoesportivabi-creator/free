/**
 * Verificação do webhook da Meta WhatsApp Cloud API.
 * GET: hub.mode + hub.verify_token + hub.challenge.
 * POST: HMAC-SHA256 do corpo bruto com WHATSAPP_APP_SECRET (X-Hub-Signature-256).
 */

import { createHmac, timingSafeEqual } from 'crypto';

export type HubChallengeQuery = {
  mode?: string;
  verifyToken?: string;
  challenge?: string;
};

export function lerHubChallenge(query: Record<string, unknown>): HubChallengeQuery {
  const pick = (chave: string): string | undefined => {
    const valor = query[chave];
    if (typeof valor === 'string') return valor;
    if (Array.isArray(valor) && typeof valor[0] === 'string') return valor[0];
    return undefined;
  };
  return {
    mode: pick('hub.mode'),
    verifyToken: pick('hub.verify_token'),
    challenge: pick('hub.challenge'),
  };
}

export function verificarHubChallenge(
  query: HubChallengeQuery,
  verifyTokenEsperado: string
): { ok: true; challenge: string } | { ok: false; status: number; erro: string } {
  if (!verifyTokenEsperado.trim()) {
    return { ok: false, status: 503, erro: 'WHATSAPP_VERIFY_TOKEN ausente' };
  }
  if (query.mode !== 'subscribe' || !query.challenge) {
    return { ok: false, status: 403, erro: 'desafio inválido' };
  }
  if (query.verifyToken !== verifyTokenEsperado) {
    return { ok: false, status: 403, erro: 'verify token não confere' };
  }
  return { ok: true, challenge: query.challenge };
}

export function assinarCorpo(rawBody: Buffer, appSecret: string): string {
  const hex = createHmac('sha256', appSecret).update(rawBody).digest('hex');
  return `sha256=${hex}`;
}

export function verificarAssinaturaHub(
  rawBody: Buffer | undefined,
  header: string | undefined,
  appSecret: string
): boolean {
  if (!appSecret.trim() || !rawBody || !header) return false;
  if (!header.startsWith('sha256=')) return false;
  const recebido = header.slice('sha256='.length).trim();
  if (!/^[0-9a-fA-F]+$/.test(recebido) || recebido.length !== 64) return false;
  const esperado = createHmac('sha256', appSecret).update(rawBody).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(esperado, 'hex'), Buffer.from(recebido, 'hex'));
  } catch {
    return false;
  }
}
