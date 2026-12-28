/**
 * Webhook Meta WhatsApp Cloud API.
 * GET devolve o hub.challenge. POST exige X-Hub-Signature-256.
 * Sem secrets, recusa. Sem envio real.
 */

import { Request, Response } from 'express';
import {
  lerHubChallenge,
  verificarAssinaturaHub,
  verificarHubChallenge,
} from '../services/whatsapp/assinatura';
import { lerWhatsAppConfig } from '../services/whatsapp/config';
import { processarWebhookWhatsApp } from '../services/whatsapp/webhook';

type RequestComRaw = Request & { rawBody?: Buffer };

function rawBodyDe(req: RequestComRaw): Buffer | undefined {
  if (req.rawBody && Buffer.isBuffer(req.rawBody)) return req.rawBody;
  if (Buffer.isBuffer(req.body)) return req.body;
  return undefined;
}

export const whatsappController = {
  verificar(req: Request, res: Response) {
    const cfg = lerWhatsAppConfig();
    const resultado = verificarHubChallenge(
      lerHubChallenge(req.query as Record<string, unknown>),
      cfg.verifyToken
    );
    if (!resultado.ok) {
      return res.status(resultado.status).json({ success: false, error: resultado.erro });
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(resultado.challenge);
  },

  async receber(req: RequestComRaw, res: Response) {
    const cfg = lerWhatsAppConfig();
    if (!cfg.appSecret) {
      return res.status(503).json({
        success: false,
        error: 'WHATSAPP_APP_SECRET ausente',
      });
    }

    const raw = rawBodyDe(req);
    const header = req.get('X-Hub-Signature-256') || undefined;
    if (!verificarAssinaturaHub(raw, header, cfg.appSecret)) {
      return res.status(401).json({ success: false, error: 'assinatura inválida' });
    }

    let body: unknown = req.body;
    if (raw && (body == null || Buffer.isBuffer(body))) {
      try {
        body = JSON.parse(raw.toString('utf8') || '{}');
      } catch {
        return res.status(400).json({ success: false, error: 'JSON inválido' });
      }
    }

    try {
      const resultado = await processarWebhookWhatsApp(body);
      return res.status(200).json({ success: true, ...resultado });
    } catch (error) {
      console.error('[WhatsApp webhook]', error);
      return res.status(200).json({ success: true, processadas: 0 });
    }
  },
};
