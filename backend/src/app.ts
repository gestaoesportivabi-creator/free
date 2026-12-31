/**
 * Aplicação Express Principal
 * SCOUT 21 PRO - Backend PostgreSQL
 */

import express, { Express } from 'express';
import cors from 'cors';
import { env } from './config/env';
import { corsEnvFromProcess, isCorsOriginAllowed } from './config/corsOrigins';
import { apiHelmet } from './config/security';
import { healthHandler } from './http/health';
import { errorMiddleware } from './middleware/error.middleware';
import { authMiddleware } from './middleware/auth.middleware';
import { tenantMiddleware } from './middleware/tenant.middleware';
import { requireStaff } from './middleware/athleteScope.middleware';
import {
  requireActiveSubscription,
  subscriptionContext,
} from './middleware/subscription.middleware';

// Routes
import authRoutes from './routes/auth.routes';
import playersRoutes from './routes/players.routes';
import matchesRoutes from './routes/matches.routes';
import schedulesRoutes from './routes/schedules.routes';
import assessmentsRoutes from './routes/assessments.routes';
import competitionsRoutes from './routes/competitions.routes';
import statTargetsRoutes from './routes/statTargets.routes';
import championshipMatchesRoutes from './routes/championshipMatches.routes';
import timeControlsRoutes from './routes/timeControls.routes';
import teamsRoutes from './routes/teams.routes';
import wellnessRoutes from './routes/wellness.routes';
import championshipsRoutes from './routes/championships.routes';
import leadsRoutes from './routes/leads.routes';
import trialRoutes from './routes/trial.routes';
import meRoutes from './routes/me.routes';
import telegramRoutes from './routes/telegram.routes';
import whatsappRoutes from './routes/whatsapp.routes';
import assistantRoutes from './routes/assistant.routes';
import webAssistantRoutes from './routes/webAssistant.routes';
import { billingRouter, stripeWebhookRouter } from './routes/stripe.routes';
import whatsappVideoRoutes from './routes/whatsappVideo.routes';
import whatsappLandingRoutes from './routes/whatsappLanding.routes';
import { startTelegramPolling } from './services/telegram/telegramPolling';

const app: Express = express();

// Middleware de segurança
app.use(apiHelmet);
app.use(cors({
  origin: (origin, callback) => {
    const allowed = isCorsOriginAllowed(origin, corsEnvFromProcess(env));
    callback(null, allowed);
  },
  credentials: true,
}));

// Webhook do Stripe: corpo CRU (assinatura), por isso ANTES do express.json().
app.use('/api/stripe', stripeWebhookRouter);

// Parser de JSON (aumentado para suportar foto base64 no cadastro/edição de atleta)
// rawBody fica no request para o HMAC do webhook WhatsApp (X-Hub-Signature-256).
app.use(express.json({
  limit: '10mb',
  verify: (req, _res, buf) => {
    (req as typeof req & { rawBody?: Buffer }).rawBody = buf;
  },
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check público (liveness). /health permanece para o processo local.
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Rotas públicas (sem autenticação)
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
// Cron do ciclo de vida do teste — protegido por Bearer CRON_SECRET no próprio router.
app.use('/api/cron', trialRoutes);
app.use('/api/telegram', telegramRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/assistant', assistantRoutes);
// Rascunho da cobrança do WhatsApp: catálogo e gating em memória. Sem Prisma, sem Stripe.
app.use('/api/whatsapp-video', whatsappVideoRoutes);
// Status da landing /whatsapp: só env, sem Prisma, sem webhook, sem envio.
app.use('/api/whatsapp-landing', whatsappLandingRoutes);

// Pagamento (Stripe): só staff autenticado e SEM requireActiveSubscription —
// quem está com o teste expirado precisa conseguir assinar.
app.use('/api/billing', authMiddleware, requireStaff, billingRouter);

// Assistente web (dashboard) — JWT + tenant; todos os usuarios logados
app.use('/api/web-assistant', authMiddleware, tenantMiddleware(), webAssistantRoutes);

// Portal do atleta e contexto da conta.
// Recebe subscriptionContext() mas NÃO requireActiveSubscription(): precisa responder
// mesmo com o teste expirado, senão o frontend não consegue mostrar a tela de expiração.
app.use('/api/me', authMiddleware, subscriptionContext(), tenantMiddleware(), meRoutes);

/**
 * Rotas de dados (staff).
 * Ordem obrigatória: auth → assinatura → tenant → papel.
 * A assinatura vem antes do tenant porque o 402 de teste expirado não depende de equipa.
 */
const staffGuard = [
  authMiddleware,
  subscriptionContext(),
  requireActiveSubscription(),
  tenantMiddleware(),
  requireStaff,
] as const;

app.use('/api/teams', ...staffGuard, teamsRoutes);
app.use('/api/players', ...staffGuard, playersRoutes);
app.use('/api/matches', ...staffGuard, matchesRoutes);
app.use('/api/schedules', ...staffGuard, schedulesRoutes);
app.use('/api/assessments', ...staffGuard, assessmentsRoutes);
app.use('/api/stat-targets', ...staffGuard, statTargetsRoutes);
app.use('/api/championship-matches', ...staffGuard, championshipMatchesRoutes);
app.use('/api/time-controls', ...staffGuard, timeControlsRoutes);
app.use('/api/wellness', ...staffGuard, wellnessRoutes);
app.use('/api/championships', ...staffGuard, championshipsRoutes);

// Competições são globais (sem tenant, mas com auth) — staff only
app.use('/api/competitions', authMiddleware, subscriptionContext(), requireActiveSubscription(), requireStaff, competitionsRoutes);

// Middleware de tratamento de erros (deve ser o último)
app.use(errorMiddleware);

// Iniciar servidor apenas se não estiver rodando como serverless function
// O Vercel não precisa do app.listen()
if (process.env.VERCEL !== '1') {
  const PORT = env.PORT;
  app.listen(PORT, () => {
    console.log(`🚀 SCOUT 21 PRO Backend rodando em http://localhost:${PORT}`);
    console.log(`📚 Ambiente: ${env.NODE_ENV}`);
    console.log(`🔗 CORS habilitado para: ${env.CORS_ORIGIN}`);
    startTelegramPolling();
  });
}

export default app;

