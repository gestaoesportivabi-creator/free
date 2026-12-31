/**
 * Configuração do webhook. Lê process.env a cada chamada para o teste
 * poder injetar secrets falsos. Nunca devolve o valor do token.
 */

export type WhatsAppConfig = {
  tokenPresente: boolean;
  appSecret: string;
  verifyToken: string;
  phoneNumberId: string;
  envioRealHabilitado: boolean;
};

export function lerWhatsAppConfig(
  ambiente: NodeJS.ProcessEnv = process.env
): WhatsAppConfig {
  return {
    tokenPresente: Boolean(String(ambiente.WHATSAPP_TOKEN || '').trim()),
    appSecret: String(ambiente.WHATSAPP_APP_SECRET || '').trim(),
    verifyToken: String(ambiente.WHATSAPP_VERIFY_TOKEN || '').trim(),
    phoneNumberId: String(ambiente.WHATSAPP_PHONE_NUMBER_ID || '').trim(),
    envioRealHabilitado: false,
  };
}

export function webhookSecretsProntos(cfg: WhatsAppConfig = lerWhatsAppConfig()): boolean {
  return Boolean(cfg.appSecret && cfg.verifyToken);
}
