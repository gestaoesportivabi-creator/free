/**
 * Cliente mock da Cloud API. Não faz HTTP, não chama graph.facebook.com
 * e não envia mensagem a ninguém. O worker de mídia também fica mockado.
 */

export type MensagemMock = {
  para: string;
  texto: string;
  em: string;
};

export type MidiaMock = {
  id: string;
  duracaoS: number;
  mime?: string;
  tamanhoBytes?: number;
  gpuUsdEstimado?: number;
};

export class MetaApiBloqueadaError extends Error {
  constructor(acao: string) {
    super(`Cloud API real bloqueada neste PR: ${acao}`);
    this.name = 'MetaApiBloqueadaError';
  }
}

export class MockWhatsAppCloudApi {
  readonly enviados: MensagemMock[] = [];
  readonly downloadsTentados: string[] = [];
  readonly chamadasHttp: string[] = [];
  private readonly midias = new Map<string, MidiaMock>();

  reset(): void {
    this.enviados.length = 0;
    this.downloadsTentados.length = 0;
    this.chamadasHttp.length = 0;
    this.midias.clear();
  }

  definirMidia(midia: MidiaMock): void {
    this.midias.set(midia.id, midia);
  }

  obterMidia(id: string): MidiaMock | undefined {
    return this.midias.get(id);
  }

  async enviarTexto(para: string, texto: string): Promise<void> {
    this.enviados.push({ para, texto, em: new Date().toISOString() });
  }

  async baixarMidia(mediaId: string): Promise<never> {
    this.downloadsTentados.push(mediaId);
    throw new MetaApiBloqueadaError('download de mídia');
  }

  async chamarGraph(caminho: string): Promise<never> {
    this.chamadasHttp.push(caminho);
    throw new MetaApiBloqueadaError(caminho);
  }
}

let clienteAtual: MockWhatsAppCloudApi = new MockWhatsAppCloudApi();

export function obterClienteWhatsApp(): MockWhatsAppCloudApi {
  return clienteAtual;
}

export function definirClienteWhatsApp(cliente: MockWhatsAppCloudApi): void {
  clienteAtual = cliente;
}

export function resetClienteWhatsApp(): MockWhatsAppCloudApi {
  clienteAtual = new MockWhatsAppCloudApi();
  return clienteAtual;
}
