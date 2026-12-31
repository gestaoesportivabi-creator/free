/**
 * Rotas públicas da landing /whatsapp.
 * GET apenas. Sem Prisma, sem webhook, sem envio de mensagem.
 */
import { Router, type Request, type Response } from 'express';
import {
  conversationConfirmationUnavailable,
  readWhatsAppLandingStatus,
} from '../services/whatsappLandingStatus';

const router = Router();

router.get('/status', (_req: Request, res: Response) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: readWhatsAppLandingStatus(process.env, _req.headers.host ?? '') });
});

router.get('/conversation-confirmation', (_req: Request, res: Response) => {
  res.json({ success: true, data: conversationConfirmationUnavailable() });
});

export default router;
