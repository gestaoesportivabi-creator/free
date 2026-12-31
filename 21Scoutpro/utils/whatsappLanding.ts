/**
 * Módulo centralizado da landing comercial /whatsapp.
 * Número, mensagem, identificador, UTM, disponibilidade, ativação e ambiente.
 * O link real permanece desligado até autorização no servidor.
 */

export const WHATSAPP_LANDING_PATH = '/whatsapp';
export const WHATSAPP_LANDING_NUMBER = '554185354337';
export const WHATSAPP_LANDING_IDENTIFIER = '[SCOUT21-INICIO-V1]';
export const WHATSAPP_LANDING_MESSAGE =
  'Olá! Quero experimentar o Scout21 e analisar um jogo de futsal.\n\n[SCOUT21-INICIO-V1]';

export const WHATSAPP_LANDING_STATES = [
  'disabled',
  'demo',
  'testing',
  'active',
  'maintenance',
] as const;

export type WhatsAppLandingState = (typeof WHATSAPP_LANDING_STATES)[number];

export const WHATSAPP_LANDING_DEFAULT_STATE: WhatsAppLandingState = 'demo';
export const WHATSAPP_LANDING_LINK_ENABLED_DEFAULT = false;

export const WHATSAPP_LANDING_UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

export type WhatsAppLandingUtmKey = (typeof WHATSAPP_LANDING_UTM_KEYS)[number];
export type WhatsAppLandingUtm = Partial<Record<WhatsAppLandingUtmKey, string>>;

export const WHATSAPP_LANDING_UTM_STORAGE_KEY = 'scout21_whatsapp_landing_utm_v1';
export const WHATSAPP_LANDING_ORIGIN_STORAGE_KEY = 'scout21_whatsapp_landing_origin_v1';

export const WHATSAPP_LANDING_EVENTS = [
  'scout_whatsapp_landing_view',
  'scout_whatsapp_demo_interaction',
  'scout_whatsapp_pdf_preview',
  'scout_whatsapp_cta_click',
  'scout_whatsapp_conversation_started',
  'scout_whatsapp_signup_completed',
  'scout_whatsapp_app_conversion',
] as const;

export type WhatsAppLandingEvent = (typeof WHATSAPP_LANDING_EVENTS)[number];

export type WhatsAppLandingServerStatus = {
  state: WhatsAppLandingState;
  authorized: boolean;
  linkEnabled: boolean;
  environment: string;
  number: string;
  identifier: string;
  conversationConfirmation: 'unavailable' | 'pending' | 'ready';
};

export type WhatsAppLandingResolved = {
  state: WhatsAppLandingState;
  authorized: boolean;
  linkEnabled: boolean;
  canOpenRealConversation: boolean;
  environment: string;
  number: string;
  identifier: string;
  visualOverride: boolean;
};

export function isWhatsAppLandingPath(pathname: string): boolean {
  const path = pathname.replace(/\/$/, '') || '/';
  return path === WHATSAPP_LANDING_PATH;
}

export function isWhatsAppLandingState(value: unknown): value is WhatsAppLandingState {
  return typeof value === 'string' && (WHATSAPP_LANDING_STATES as readonly string[]).includes(value);
}

export function readUtmFromSearch(search: string): WhatsAppLandingUtm {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const utm: WhatsAppLandingUtm = {};
  for (const key of WHATSAPP_LANDING_UTM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) utm[key] = value.slice(0, 120);
  }
  return utm;
}

export function persistWhatsAppLandingUtm(utm: WhatsAppLandingUtm): void {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(utm).length === 0) return;
    window.sessionStorage.setItem(WHATSAPP_LANDING_UTM_STORAGE_KEY, JSON.stringify(utm));
    window.sessionStorage.setItem(WHATSAPP_LANDING_ORIGIN_STORAGE_KEY, WHATSAPP_LANDING_PATH);
  } catch {
    /* ignore */
  }
}

export function loadWhatsAppLandingUtm(): WhatsAppLandingUtm {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(WHATSAPP_LANDING_UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as WhatsAppLandingUtm;
    const utm: WhatsAppLandingUtm = {};
    for (const key of WHATSAPP_LANDING_UTM_KEYS) {
      const value = parsed?.[key];
      if (typeof value === 'string' && value.trim()) utm[key] = value.trim().slice(0, 120);
    }
    return utm;
  } catch {
    return {};
  }
}

export function captureWhatsAppLandingUtm(search?: string): WhatsAppLandingUtm {
  const fromUrl = readUtmFromSearch(
    search ?? (typeof window !== 'undefined' ? window.location.search : ''),
  );
  if (Object.keys(fromUrl).length > 0) {
    persistWhatsAppLandingUtm(fromUrl);
    return fromUrl;
  }
  return loadWhatsAppLandingUtm();
}

export function buildWhatsAppLandingMessage(utm: WhatsAppLandingUtm = {}): string {
  const extras = WHATSAPP_LANDING_UTM_KEYS.filter((key) => utm[key]).map(
    (key) => `${key}=${utm[key]}`,
  );
  if (extras.length === 0) return WHATSAPP_LANDING_MESSAGE;
  return `${WHATSAPP_LANDING_MESSAGE}\n${extras.join('&')}`;
}

export function encodeWhatsAppText(text: string): string {
  return encodeURIComponent(text);
}

export function buildWhatsAppLandingHref(input: {
  number?: string;
  message?: string;
  utm?: WhatsAppLandingUtm;
  linkEnabled: boolean;
  canOpenRealConversation: boolean;
}): string | null {
  if (!input.linkEnabled || !input.canOpenRealConversation) return null;
  const number = (input.number ?? WHATSAPP_LANDING_NUMBER).replace(/\D/g, '');
  if (!number) return null;
  const message = input.message ?? buildWhatsAppLandingMessage(input.utm ?? {});
  return `https://wa.me/${number}?text=${encodeWhatsAppText(message)}`;
}

export function defaultServerStatus(): WhatsAppLandingServerStatus {
  return {
    state: WHATSAPP_LANDING_DEFAULT_STATE,
    authorized: false,
    linkEnabled: WHATSAPP_LANDING_LINK_ENABLED_DEFAULT,
    environment: 'demo',
    number: WHATSAPP_LANDING_NUMBER,
    identifier: WHATSAPP_LANDING_IDENTIFIER,
    conversationConfirmation: 'unavailable',
  };
}

/**
 * Query string e controle visual não autorizam envio real.
 * testing/active só valem com authorized=true vindo do servidor.
 */
export function resolveWhatsAppLandingState(input: {
  server?: Partial<WhatsAppLandingServerStatus> | null;
  visualState?: string | null;
}): WhatsAppLandingResolved {
  const fallback = defaultServerStatus();
  const serverState = isWhatsAppLandingState(input.server?.state)
    ? input.server!.state
    : fallback.state;
  const authorized = input.server?.authorized === true;
  const linkEnabled = input.server?.linkEnabled === true;
  const environment =
    typeof input.server?.environment === 'string' && input.server.environment.trim()
      ? input.server.environment.trim()
      : fallback.environment;
  const number =
    typeof input.server?.number === 'string' && input.server.number.trim()
      ? input.server.number.replace(/\D/g, '')
      : fallback.number;
  const identifier =
    typeof input.server?.identifier === 'string' && input.server.identifier.trim()
      ? input.server.identifier.trim()
      : fallback.identifier;

  let state = serverState;
  if ((state === 'testing' || state === 'active') && !authorized) {
    state = 'demo';
  }

  let visualOverride = false;
  if (isWhatsAppLandingState(input.visualState) && input.visualState !== state) {
    visualOverride = true;
    if (input.visualState === 'testing' || input.visualState === 'active') {
      state = authorized ? input.visualState : 'demo';
    } else {
      state = input.visualState;
    }
  }

  const canOpenRealConversation =
    authorized &&
    linkEnabled &&
    (state === 'testing' || state === 'active') &&
    !visualOverride;

  return {
    state,
    authorized,
    linkEnabled: canOpenRealConversation,
    canOpenRealConversation,
    environment,
    number,
    identifier,
    visualOverride,
  };
}

export function readVisualStateFromSearch(search: string): WhatsAppLandingState | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const value = params.get('estado_visual');
  return isWhatsAppLandingState(value) ? value : null;
}

export function ctaAvailabilityCopy(state: WhatsAppLandingState): string {
  if (state === 'disabled') return 'O atendimento pelo WhatsApp está desligado nesta página.';
  if (state === 'maintenance') return 'O atendimento pelo WhatsApp está em manutenção.';
  if (state === 'demo') {
    return 'Demonstração. O envio real pelo WhatsApp está desativado.';
  }
  if (state === 'testing') {
    return 'Ambiente de teste. O envio real só abre com autorização no servidor.';
  }
  return 'Toque para abrir o WhatsApp com a mensagem inicial.';
}
