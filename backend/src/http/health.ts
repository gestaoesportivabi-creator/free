import type { Request, Response } from 'express';

/** Liveness público: sem autenticação e sem consultar o banco. */
export function healthPayload() {
  return {
    success: true,
    status: 'ok' as const,
    service: 'scout21-api',
  };
}

export function healthHandler(_req: Request, res: Response): void {
  res.status(200).json(healthPayload());
}
