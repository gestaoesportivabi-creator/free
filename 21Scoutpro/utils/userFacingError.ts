const CODE_MESSAGES: Record<string, string> = {
  trial_expired: 'Seu período de teste terminou. A consulta continua disponível.',
  email_not_verified: 'Confirme seu e-mail para continuar. Você pode reenviar o link no aviso do topo.',
  user_inactive: 'Esta conta está inativa. Fale com o responsável do clube.',
  USER_INACTIVE: 'Esta conta está inativa. Fale com o responsável do clube.',
  unauthorized: 'Sua sessão expirou. Entre de novo para continuar.',
  forbidden: 'Você não tem permissão para esta ação.',
  not_found: 'Não encontramos o que você pediu.',
  conflict: 'Este registro mudou em outro lugar. Atualize a tela e tente de novo.',
};

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Os dados enviados não puderam ser usados. Confira os campos e tente de novo.',
  401: 'Sua sessão expirou. Entre de novo para continuar.',
  402: 'Seu período de teste terminou. A consulta continua disponível.',
  403: 'Você não tem permissão para esta ação.',
  404: 'Não encontramos o que você pediu.',
  409: 'Este registro mudou em outro lugar. Atualize a tela e tente de novo.',
  429: 'Muitas tentativas. Espere um pouco e tente de novo.',
  500: 'O servidor não conseguiu concluir. Tente novamente em instantes.',
  502: 'O servidor não conseguiu concluir. Tente novamente em instantes.',
  503: 'O servidor está indisponível no momento. Tente novamente em instantes.',
};

function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (value instanceof Error) return value.message.trim();
  return '';
}

function looksLikeRawCode(text: string): boolean {
  if (!text) return true;
  if (/^Erro\s+\d{3}$/i.test(text)) return true;
  if (/^\d{3}$/.test(text)) return true;
  if (/^[A-Z][A-Z0-9_]{2,}$/.test(text)) return true;
  if (/^[a-z][a-z0-9]+(_[a-z0-9]+)+$/.test(text)) return true;
  if (/failed to fetch|networkerror|econnrefused|etimedout|load failed/i.test(text)) return true;
  return false;
}

/**
 * Mensagem segura para a tela: português, sem código cru nem status HTTP.
 */
export function userFacingError(
  error: unknown,
  fallback = 'Não foi possível concluir. Tente novamente.'
): string {
  if (error && typeof error === 'object' && 'status' in error && 'code' in error) {
    const status = Number((error as { status?: unknown }).status);
    const code = asText((error as { code?: unknown }).code);
    if (CODE_MESSAGES[code]) return CODE_MESSAGES[code];
    const message = asText((error as { message?: unknown }).message);
    if (message && !looksLikeRawCode(message) && message !== code) return message;
    if (STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
  }

  const text = asText(error);
  if (!text) return fallback;
  if (CODE_MESSAGES[text]) return CODE_MESSAGES[text];

  const statusMatch = text.match(/^Erro\s+(\d{3})$/i);
  if (statusMatch) {
    return STATUS_MESSAGES[Number(statusMatch[1])] || fallback;
  }

  if (/failed to fetch|networkerror|econnrefused|etimedout|load failed/i.test(text)) {
    return 'Sem conexão com o servidor. Verifique a internet e tente novamente.';
  }

  if (looksLikeRawCode(text)) return fallback;
  return text;
}

export function userFacingHttpError(
  status: number,
  raw?: string | null,
  fallback = 'Não foi possível concluir. Tente novamente.'
): string {
  const text = (raw || '').trim();
  if (text && CODE_MESSAGES[text]) return CODE_MESSAGES[text];
  if (text && !looksLikeRawCode(text)) return text;
  return STATUS_MESSAGES[status] || fallback;
}
