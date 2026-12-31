/**
 * Rotas de rascunho da cobrança do Assistente WhatsApp.
 * Públicas, sem Prisma, sem Stripe, sem escrita em banco.
 */
import { Router, type Request, type Response } from 'express';
import {
  avaliarAcesso,
  catalogoCobranca,
  checkoutBloqueado,
  type DireitoRascunho,
} from '../services/whatsappVideoCobranca';

const router = Router();

router.get('/planos', (_req: Request, res: Response) => {
  res.json({ success: true, data: catalogoCobranca() });
});

router.post('/avaliar', (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const optedInAt = body.opted_in_at ? new Date(body.opted_in_at) : null;
    const agora = body.agora ? new Date(body.agora) : new Date();
    const direito = (body.direito ?? null) as DireitoRascunho | null;
    const resultado = avaliarAcesso({
      optedInAt: optedInAt && !Number.isNaN(optedInAt.getTime()) ? optedInAt : null,
      agora: Number.isNaN(agora.getTime()) ? new Date() : agora,
      autorizouImagem: Boolean(body.autorizou_imagem),
      clipesProntos: Number(body.clipes_prontos ?? 0),
      gpuUsdGasto: Number(body.gpu_usd_gasto ?? 0),
      gpuUsdEstimado: Number(body.gpu_usd_estimado ?? 0),
      duracaoS: Number(body.duracao_s ?? 0),
      jobFalhou: Boolean(body.job_falhou),
      direito,
      appTrialEndsAt: body.app_trial_ends_at ? new Date(body.app_trial_ends_at) : null,
    });
    res.json({ success: true, data: resultado });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'avaliacao_invalida';
    res.status(400).json({ success: false, error: message });
  }
});

function recusarCheckout(_req: Request, res: Response) {
  const bloqueio = checkoutBloqueado();
  res.status(bloqueio.status).json({ success: false, data: bloqueio });
}

router.get('/checkout', recusarCheckout);
router.post('/checkout', recusarCheckout);
router.post('/pix', recusarCheckout);
router.post('/stripe', recusarCheckout);

export default router;
