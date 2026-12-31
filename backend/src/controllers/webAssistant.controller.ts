/**
 * Web Assistant controller — JWT auth, tenant-scoped chat.
 * Rotas de compatibilidade atendidas pelo simulador. Sem Hermes.
 */

import { Request, Response } from 'express';
import { getLastMatchSummary } from '../services/insights/coachInsights.service';
import { listVideoRegistry } from '../services/insights/coachOpponents.service';
import { checkRateLimit } from '../services/webAssistant.service';
import {
  askSimulator,
  assertTeamAccess,
  extractQuestion,
  isSharedAssistantEnabled,
  listHistory,
  SharedAssistantDenied,
  SharedAssistantInvalid,
  validateMessageId,
  validateQuestion,
  writeSseAnswer,
} from '../services/sharedAssistant.simulator';
import { logAssistantAudit, webSessionKey } from '../utils/assistantAudit.helper';

function sendKnownError(res: Response, err: unknown) {
  if (err instanceof SharedAssistantDenied) {
    return res.status(403).json({ success: false, error: err.message });
  }
  if (err instanceof SharedAssistantInvalid) {
    return res.status(400).json({ success: false, error: err.message });
  }
  return null;
}

export const webAssistantController = {
  async status(req: Request, res: Response) {
    const user = req.user!;
    const tenant = req.tenantInfo!;
    const isStaff = (user.user_type ?? 'staff') !== 'athlete';

    let lastMatch: {
      opponent: string;
      date: string;
      result: string | null;
      videoUrl: string | null;
    } | null = null;
    let videoCount = 0;

    if (isStaff) {
      try {
        const [last, registry] = await Promise.all([
          getLastMatchSummary(tenant),
          listVideoRegistry(tenant),
        ]);
        if (last.match) {
          lastMatch = {
            opponent: last.match.opponent,
            date: last.match.date,
            result: last.match.result,
            videoUrl: last.match.videoUrl,
          };
        }
        videoCount = registry.total;
      } catch {
        /* status parcial ok */
      }
    }

    return res.json({
      success: true,
      data: {
        userId: user.id,
        enabled: isSharedAssistantEnabled(),
        historyEnabled: true,
        provider: 'codex',
        userName: user.name,
        role: user.role_id,
        userType: user.user_type ?? 'staff',
        equipeCount: tenant?.equipe_ids?.length ?? 0,
        youtubeScoutEnabled: isStaff,
        lastMatch,
        videoCount,
      },
    });
  },

  async history(req: Request, res: Response) {
    try {
      const teamId = String(req.query.teamId ?? '');
      const after = Number.parseInt(String(req.query.after ?? '0'), 10) || 0;
      assertTeamAccess(teamId, req.tenantInfo?.equipe_ids);
      const data = listHistory(req.user!.id, teamId, after);
      return res.json({ success: true, data });
    } catch (err) {
      return sendKnownError(res, err) ?? res.status(500).json({ success: false, error: 'Falha ao ler o histórico.' });
    }
  },

  async chatStream(req: Request, res: Response) {
    const user = req.user!;
    const tenant = req.tenantInfo!;

    if (!checkRateLimit(user.id)) {
      return res.status(429).json({
        success: false,
        error: 'Muitas mensagens em pouco tempo. Aguarde um minuto.',
      });
    }

    try {
      const teamId = String((req.body as { teamId?: string }).teamId ?? '');
      const messageId = String(
        (req.body as { messageId?: string }).messageId ?? req.header('Idempotency-Key') ?? ''
      );
      assertTeamAccess(teamId, tenant?.equipe_ids);
      validateMessageId(messageId);
      const question = extractQuestion((req.body as { messages?: unknown }).messages);
      validateQuestion(question);

      const { turn } = askSimulator({
        ownerId: user.id,
        teamId,
        messageId,
        question,
      });

      res.on('finish', () => {
        if (res.statusCode >= 500) return;
        void logAssistantAudit({
          sessionKey: webSessionKey(user.id),
          userId: user.id,
          userName: user.name,
          endpoint: '/web-assistant/chat/stream',
          method: 'POST',
          question,
          statusCode: res.statusCode,
        });
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.setHeader('X-Message-Id', messageId);
      res.flushHeaders?.();
      res.write(writeSseAnswer(turn.answer ?? ''));
      res.end();
      return undefined;
    } catch (err) {
      return sendKnownError(res, err) ?? res.status(500).json({ success: false, error: 'Falha ao enviar a pergunta.' });
    }
  },
};
