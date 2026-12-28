/**
 * CORS restrito por ambiente.
 * Origens permitidas vêm de CORS_ORIGIN (lista separada por vírgula) e FRONTEND_URL.
 * Em produção também entram o domínio canónico e os hosts desta deployment Vercel.
 * Pedidos sem Origin (curl, health check, same-origin simples) passam.
 */

export type CorsEnv = {
  nodeEnv: string;
  corsOrigin: string;
  frontendUrl: string;
  vercel?: string;
  vercelUrl?: string;
  vercelBranchUrl?: string;
  vercelProjectProductionUrl?: string;
};

export function normalizeOrigin(value: string): string | null {
  const trimmed = value.trim().replace(/\/$/, '');
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

function addOrigin(target: Set<string>, value: string | undefined): void {
  if (!value) return;
  const origin = normalizeOrigin(value);
  if (origin) target.add(origin);
}

/** Apex e www do FRONTEND_URL, sem gravar o domínio no código. */
export function frontendOriginAliases(frontendUrl: string): string[] {
  const origin = normalizeOrigin(frontendUrl);
  if (!origin) return [];
  try {
    const url = new URL(origin);
    const aliases = new Set<string>([url.origin]);
    if (url.hostname.startsWith('www.')) {
      aliases.add(`${url.protocol}//${url.hostname.slice(4)}`);
    } else if (url.hostname.includes('.')) {
      aliases.add(`${url.protocol}//www.${url.hostname}`);
    }
    return [...aliases];
  } catch {
    return [origin];
  }
}

export function allowedCorsOrigins(cfg: CorsEnv): Set<string> {
  const allowed = new Set<string>();
  for (const part of cfg.corsOrigin.split(',')) {
    addOrigin(allowed, part);
  }
  addOrigin(allowed, cfg.frontendUrl);

  const isProdLike = cfg.nodeEnv === 'production' || cfg.vercel === '1';
  if (isProdLike) {
    for (const origin of frontendOriginAliases(cfg.frontendUrl)) allowed.add(origin);
  }

  addOrigin(allowed, cfg.vercelUrl);
  addOrigin(allowed, cfg.vercelBranchUrl);
  addOrigin(allowed, cfg.vercelProjectProductionUrl);
  return allowed;
}

function isLocalDevOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    const localHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    return localHost && (url.protocol === 'http:' || url.protocol === 'https:');
  } catch {
    return false;
  }
}

export function isCorsOriginAllowed(origin: string | undefined, cfg: CorsEnv): boolean {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;
  if (allowedCorsOrigins(cfg).has(normalized)) return true;

  const allowLocal = cfg.nodeEnv !== 'production' && cfg.vercel !== '1';
  return allowLocal && isLocalDevOrigin(normalized);
}

export function corsEnvFromProcess(envLike: {
  NODE_ENV: string;
  CORS_ORIGIN: string;
  FRONTEND_URL: string;
}): CorsEnv {
  return {
    nodeEnv: envLike.NODE_ENV,
    corsOrigin: envLike.CORS_ORIGIN,
    frontendUrl: envLike.FRONTEND_URL,
    vercel: process.env.VERCEL,
    vercelUrl: process.env.VERCEL_URL,
    vercelBranchUrl: process.env.VERCEL_BRANCH_URL,
    vercelProjectProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  };
}
