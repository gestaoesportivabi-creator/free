/**
 * Eventos da landing /whatsapp.
 * GA4 existente; só dispara com consentimento de cookies.
 * conversation_started nunca sai de um clique.
 */
import { hasAnalyticsConsent, track } from './analytics';
import {
  captureWhatsAppLandingUtm,
  type WhatsAppLandingEvent,
  type WhatsAppLandingUtm,
} from './whatsappLanding';

export function trackWhatsAppLandingEvent(
  event: WhatsAppLandingEvent,
  params: Record<string, string | number | boolean | null | undefined> = {},
  utm: WhatsAppLandingUtm = captureWhatsAppLandingUtm(),
): boolean {
  if (event === 'scout_whatsapp_conversation_started' && params.backend_confirmed !== true) {
    return false;
  }
  if (!hasAnalyticsConsent()) return false;
  track(event, {
    ...utm,
    ...params,
    landing: 'whatsapp',
  });
  return true;
}

export function trackConversationStartedIfConfirmed(input: {
  backendConfirmed: boolean;
  conversationId?: string | null;
}): boolean {
  if (!input.backendConfirmed) return false;
  return trackWhatsAppLandingEvent('scout_whatsapp_conversation_started', {
    backend_confirmed: true,
    conversation_id: input.conversationId ?? undefined,
  });
}
