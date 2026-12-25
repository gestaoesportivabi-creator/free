/**
 * Defaults do plano do PR #38, iguais a assistente-whatsapp/defaults.py.
 * Não lê TRIAL_DURATION_DAYS e não altera a conta do app.
 * O robô não cobra. Cloud API fica em número novo; o 99148 segue humano.
 */

export const EXPERIENCIA_DIAS = 7;
export const CLIPES_MAX = 3;
export const CLIPE_MAX_S = 60;
export const GPU_TETO_USD_POR_TELEFONE = 2.0;
export const GPU_USD_ESTIMADO_CLIPE = 0.5;
export const OFERTA_JOGO_BRL = 49;
export const OFERTA_MES_BRL = 149;
export const APP_TRIAL_DIAS = 30;
export const OPT_IN_VERSAO = 'wa-experiencia-7d-1';
export const BOT_COBRA = false;
export const CANAL_ROBO = 'cloud_api_numero_novo';
export const NUMERO_HUMANO = '(48) 99148-6176';
export const NUMERO_HUMANO_WA = '5548991486176';

export const TEXTO_OPT_IN =
  'A análise de vídeo pelo WhatsApp do Scout 21 é grátis por 7 dias, ' +
  'contados deste sim. Nesses 7 dias você pode enviar até 3 clipes, de no ' +
  'máximo 60 segundos cada. Não inclui jogo completo. No 8º dia, ou ao ' +
  'acabar os 3 clipes, a análise deixa de ser grátis: R$ 49 por jogo de até ' +
  '40 minutos, ou R$ 149 por mês com 4 jogos. Este chat não pede cartão e ' +
  'não cobra. Se você criar conta no site, o teste do aplicativo continua ' +
  'sendo de 30 dias, outro prazo, outro serviço. Ao continuar, você confirma ' +
  'que tem autorização para enviar a imagem destes atletas, inclusive menores.';

export const TEXTO_OPT_IN_PEDIDO_SIM =
  TEXTO_OPT_IN +
  '\n\nResponda SIM para começar. Suporte humano: (48) 99148-6176.';

export const TEXTO_OFERTA =
  'Seus 7 dias de análise grátis no WhatsApp terminaram (ou a cota de 3 ' +
  'clipes acabou). Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, ' +
  'sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no ' +
  '(48) 99148-6176.';

export const TEXTO_SEM_SIM =
  'Antes do vídeo preciso do seu sim no texto dos 7 dias e da autorização da imagem dos atletas.';

export const TEXTO_RECUSA_OPT_IN =
  'Sem o sim do opt-in não há análise. Quando quiser, responda SIM. Suporte humano: (48) 99148-6176.';

export const TEXTO_FILMAR =
  'Manda o clipe como documento, não como vídeo da galeria. Até 60 segundos.\n\n' +
  'Celular deitado, parado, num ponto alto, vendo a quadra inteira. Não acompanhe a bola. Camisas de cores diferentes. Número legível, se der.\n\n' +
  'Quando eu receber, aviso. O PDF é estimativa: posse e tempo de bola. Passe não entra.';

export const TEXTO_RECEBIDO =
  'Recebi o clipe. Vou analisar e te mando o PDF aqui. Se passar de 10 minutos, eu aviso.';

export const TEXTO_AINDA_NO_ANTERIOR =
  'Ainda estou no clipe anterior. Te chamo quando o PDF sair.';

export const TEXTO_CLIPE_LONGO =
  'Este clipe passou do limite da experiência (60 segundos, como documento). Corta um lance e manda de novo. Jogo inteiro é o pacote pago.';

export const TEXTO_CLIPE_CURTO =
  'Arquivo com menos de 5 segundos para na hora. Manda um clipe um pouco maior, até 60 segundos.';

export const TEXTO_YOUTUBE_INSTAGRAM =
  'Eu não baixo vídeo dessas redes. Manda o arquivo ou, no pacote pago, um link do Drive compartilhado.';

export const TEXTO_HUMANO =
  'Vou te deixar com uma pessoa. Chama no (48) 99148-6176 e diz que veio do Scout 21 Vídeo. Este número daqui é o robô.';

export const TEXTO_FALHA =
  'Não consegui fechar este clipe. Não contei na sua cota. Pode mandar de novo uma vez. Se repetir, fala com a gente no (48) 99148-6176.';

export function experienciaAte(optedInAt: Date): Date {
  return new Date(optedInAt.getTime() + EXPERIENCIA_DIAS * 24 * 60 * 60 * 1000);
}

export function soDigitos(valor: string): string {
  return String(valor || '').replace(/\D/g, '');
}

export function ehNumeroHumano(valor: string): boolean {
  const digitos = soDigitos(valor);
  return digitos === NUMERO_HUMANO_WA || digitos.endsWith('48991486176');
}

export function normalizarTelefone(valor: string): string {
  const digitos = soDigitos(valor);
  if (!digitos) return '';
  if (digitos.startsWith('55')) return digitos;
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  return digitos;
}
