import { getApiUrl } from '../config';
import {
  defaultServerStatus,
  resolveWhatsAppLandingState,
  type WhatsAppLandingResolved,
  type WhatsAppLandingServerStatus,
} from './whatsappLanding';

export async function fetchWhatsAppLandingStatus(): Promise<WhatsAppLandingServerStatus> {
  const fallback = defaultServerStatus();
  try {
    const res = await fetch(`${getApiUrl()}/whatsapp-landing/status`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;
    const json = (await res.json()) as { data?: Partial<WhatsAppLandingServerStatus> };
    const data = json?.data;
    if (!data) return fallback;
    return {
      ...fallback,
      ...data,
      authorized: data.authorized === true,
      linkEnabled: data.linkEnabled === true,
    };
  } catch {
    return fallback;
  }
}

export async function fetchConversationConfirmation(): Promise<{
  confirmed: boolean;
  conversationId: string | null;
}> {
  try {
    const res = await fetch(`${getApiUrl()}/whatsapp-landing/conversation-confirmation`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { confirmed: false, conversationId: null };
    const json = (await res.json()) as {
      data?: { confirmed?: boolean; conversation_id?: string | null };
    };
    return {
      confirmed: json?.data?.confirmed === true,
      conversationId: json?.data?.conversation_id ?? null,
    };
  } catch {
    return { confirmed: false, conversationId: null };
  }
}

export async function resolveWhatsAppLandingFromServer(
  visualState?: string | null,
): Promise<WhatsAppLandingResolved> {
  const server = await fetchWhatsAppLandingStatus();
  return resolveWhatsAppLandingState({ server, visualState });
}
