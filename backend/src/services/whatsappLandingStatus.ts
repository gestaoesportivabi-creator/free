/**
 * Status da landing /whatsapp. Lê só variáveis de ambiente.
 * Sem Prisma, sem escrita, sem webhook, sem envio de mensagem.
 */

export const WHATSAPP_LANDING_STATES = [
  'disabled',
  'demo',
  'testing',
  'active',
  'maintenance',
] as const;

export type WhatsAppLandingState = (typeof WHATSAPP_LANDING_STATES)[number];

export type WhatsAppLandingStatus = {
  state: WhatsAppLandingState;
  authorized: boolean;
  linkEnabled: boolean;
  environment: string;
  number: string;
  identifier: string;
  conversationConfirmation: 'unavailable';
};

const DEFAULT_NUMBER = '554185354337';
const DEFAULT_IDENTIFIER = '[SCOUT21-INICIO-V1]';

function isState(value: string | undefined): value is WhatsAppLandingState {
  return Boolean(value && (WHATSAPP_LANDING_STATES as readonly string[]).includes(value));
}

export function readWhatsAppLandingStatus(
  env: NodeJS.ProcessEnv = process.env,
): WhatsAppLandingStatus {
  const requested = env.WHATSAPP_LANDING_STATE?.trim();
  const authorized = env.WHATSAPP_LANDING_SERVER_AUTH === '1';
  const linkFlag = env.WHATSAPP_LANDING_LINK_ENABLED === '1';
  const environment = env.WHATSAPP_LANDING_ENVIRONMENT?.trim() || 'demo';
  const number = (env.WHATSAPP_LANDING_NUMBER?.trim() || DEFAULT_NUMBER).replace(/\D/g, '');
  const identifier = env.WHATSAPP_LANDING_IDENTIFIER?.trim() || DEFAULT_IDENTIFIER;

  let state: WhatsAppLandingState = isState(requested) ? requested : 'demo';
  if ((state === 'testing' || state === 'active') && !authorized) {
    state = 'demo';
  }

  const linkEnabled =
    authorized && linkFlag && (state === 'testing' || state === 'active');

  return {
    state,
    authorized,
    linkEnabled,
    environment,
    number,
    identifier,
    conversationConfirmation: 'unavailable',
  };
}

export function conversationConfirmationUnavailable() {
  return {
    confirmed: false,
    reason: 'backend_confirmation_unavailable',
    conversation_started: false,
  };
}
