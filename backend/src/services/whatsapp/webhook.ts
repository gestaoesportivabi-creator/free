/**
 * Orquestra o POST do webhook: lê o envelope, ignora status, processa mensagens.
 * Não baixa mídia e não chama a Meta.
 */

import { canalEhNumeroHumano, processarMensagem } from './estado';
import { obterClienteWhatsApp } from './mockCloudApi';
import { lerEnvelope } from './payload';

export type ResultadoWebhook = {
  processadas: number;
  ignoradas: number;
  statuses: number;
  recusadoNumeroHumano: boolean;
};

export async function processarWebhookWhatsApp(body: unknown): Promise<ResultadoWebhook> {
  const envelope = lerEnvelope(body);
  if (canalEhNumeroHumano(envelope.displayPhoneNumber)) {
    return {
      processadas: 0,
      ignoradas: envelope.mensagens.length,
      statuses: envelope.statuses,
      recusadoNumeroHumano: true,
    };
  }

  let processadas = 0;
  let ignoradas = 0;
  const cliente = obterClienteWhatsApp();
  for (const mensagem of envelope.mensagens) {
    const resultado = await processarMensagem(mensagem, { cliente });
    if (resultado.ignorada) ignoradas += 1;
    else processadas += 1;
  }

  return {
    processadas,
    ignoradas,
    statuses: envelope.statuses,
    recusadoNumeroHumano: false,
  };
}
