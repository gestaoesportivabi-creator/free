/**
 * Leitura do envelope da Cloud API. Só extrai o que a máquina de estados usa.
 */

export type MensagemEntrada = {
  wamid: string;
  de: string;
  tipo: string;
  texto: string;
  mediaId: string | null;
  timestamp: string | null;
};

export type EnvelopeWhatsApp = {
  object: string | null;
  phoneNumberId: string | null;
  displayPhoneNumber: string | null;
  mensagens: MensagemEntrada[];
  statuses: number;
};

function asRecord(valor: unknown): Record<string, unknown> | null {
  if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
    return valor as Record<string, unknown>;
  }
  return null;
}

function asArray(valor: unknown): unknown[] {
  return Array.isArray(valor) ? valor : [];
}

function textoDaMensagem(msg: Record<string, unknown>): string {
  const text = asRecord(msg.text);
  if (text && typeof text.body === 'string') return text.body;
  const button = asRecord(msg.button);
  if (button && typeof button.text === 'string') return button.text;
  const interactive = asRecord(msg.interactive);
  const buttonReply = interactive ? asRecord(interactive.button_reply) : null;
  if (buttonReply && typeof buttonReply.title === 'string') return buttonReply.title;
  const listReply = interactive ? asRecord(interactive.list_reply) : null;
  if (listReply && typeof listReply.title === 'string') return listReply.title;
  return '';
}

function mediaIdDaMensagem(msg: Record<string, unknown>): string | null {
  for (const chave of ['video', 'document', 'audio', 'image']) {
    const bloco = asRecord(msg[chave]);
    if (bloco && typeof bloco.id === 'string' && bloco.id) return bloco.id;
  }
  return null;
}

export function lerEnvelope(body: unknown): EnvelopeWhatsApp {
  const raiz = asRecord(body) || {};
  const mensagens: MensagemEntrada[] = [];
  let statuses = 0;
  let phoneNumberId: string | null = null;
  let displayPhoneNumber: string | null = null;

  for (const entry of asArray(raiz.entry)) {
    const entryObj = asRecord(entry);
    if (!entryObj) continue;
    for (const change of asArray(entryObj.changes)) {
      const changeObj = asRecord(change);
      const value = changeObj ? asRecord(changeObj.value) : null;
      if (!value) continue;
      const metadata = asRecord(value.metadata);
      if (metadata) {
        if (typeof metadata.phone_number_id === 'string') {
          phoneNumberId = metadata.phone_number_id;
        }
        if (typeof metadata.display_phone_number === 'string') {
          displayPhoneNumber = metadata.display_phone_number;
        }
      }
      statuses += asArray(value.statuses).length;
      for (const item of asArray(value.messages)) {
        const msg = asRecord(item);
        if (!msg) continue;
        mensagens.push({
          wamid: typeof msg.id === 'string' ? msg.id : '',
          de: typeof msg.from === 'string' ? msg.from : '',
          tipo: typeof msg.type === 'string' ? msg.type : 'unknown',
          texto: textoDaMensagem(msg),
          mediaId: mediaIdDaMensagem(msg),
          timestamp: typeof msg.timestamp === 'string' ? msg.timestamp : null,
        });
      }
    }
  }

  return {
    object: typeof raiz.object === 'string' ? raiz.object : null,
    phoneNumberId,
    displayPhoneNumber,
    mensagens,
    statuses,
  };
}

export function envelopeTexto(opts: {
  de: string;
  texto: string;
  wamid?: string;
  phoneNumberId?: string;
  displayPhoneNumber?: string;
}): unknown {
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WABA_MOCK',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: opts.displayPhoneNumber || '15550001111',
                phone_number_id: opts.phoneNumberId || 'PHONE_NUMBER_ID_MOCK',
              },
              messages: [
                {
                  from: opts.de,
                  id: opts.wamid || `wamid.${opts.de}.${opts.texto}`,
                  timestamp: '1766660000',
                  type: 'text',
                  text: { body: opts.texto },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

export function envelopeVideo(opts: {
  de: string;
  mediaId: string;
  wamid?: string;
  tipo?: 'video' | 'document';
  caption?: string;
}): unknown {
  const tipo = opts.tipo || 'video';
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WABA_MOCK',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: '15550001111',
                phone_number_id: 'PHONE_NUMBER_ID_MOCK',
              },
              messages: [
                {
                  from: opts.de,
                  id: opts.wamid || `wamid.${opts.de}.${opts.mediaId}`,
                  timestamp: '1766660000',
                  type: tipo,
                  [tipo]: {
                    id: opts.mediaId,
                    mime_type: tipo === 'video' ? 'video/mp4' : 'application/octet-stream',
                    caption: opts.caption,
                  },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

export function envelopeStatus(opts: { displayPhoneNumber?: string } = {}): unknown {
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WABA_MOCK',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: opts.displayPhoneNumber || '15550001111',
                phone_number_id: 'PHONE_NUMBER_ID_MOCK',
              },
              statuses: [{ id: 'wamid.status', status: 'delivered' }],
            },
          },
        ],
      },
    ],
  };
}
