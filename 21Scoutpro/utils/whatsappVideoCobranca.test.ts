import { describe, expect, it } from 'vitest';
import {
  APP_TRIAL_DIAS,
  BOT_COBRA,
  CHECKOUT_HABILITADO,
  EXPERIENCIA_DIAS,
  OFERTA_JOGO_BRL,
  OFERTA_MES_BRL,
  PLANOS_UPGRADE,
  SCOUT_VIDEO_PATH,
  TEXTO_OFERTA,
  UPGRADE_CTA_HREF,
  avaliarGatingUi,
  catalogoUpgrade,
  isScoutVideoPath,
  motivoParaTecnico,
} from './whatsappVideoCobranca';

const OPT_IN = new Date('2026-12-01T12:00:00.000Z');

describe('upgrade Scout 21 Vídeo', () => {
  it('anuncia R$ 49 e R$ 149, 7 dias no WhatsApp e 30 no app, sem checkout', () => {
    const catalogo = catalogoUpgrade();
    expect(EXPERIENCIA_DIAS).toBe(7);
    expect(APP_TRIAL_DIAS).toBe(30);
    expect(OFERTA_JOGO_BRL).toBe(49);
    expect(OFERTA_MES_BRL).toBe(149);
    expect(BOT_COBRA).toBe(false);
    expect(CHECKOUT_HABILITADO).toBe(false);
    expect(catalogo.planos.map((p) => p.precoBrl)).toEqual([0, 49, 149]);
    expect(PLANOS_UPGRADE).toHaveLength(3);
    expect(TEXTO_OFERTA).toContain('não cobra');
    expect(TEXTO_OFERTA).not.toContain('Pix');
    expect(UPGRADE_CTA_HREF).toContain('5548991486176');
    expect(isScoutVideoPath('/scout-21-video')).toBe(true);
    expect(isScoutVideoPath('/scout-21-video/')).toBe(true);
    expect(SCOUT_VIDEO_PATH).toBe('/scout-21-video');
  });

  it('dia 8 bloqueia mesmo com trial do app ativo', () => {
    const resultado = avaliarGatingUi({
      optedInAt: OPT_IN,
      agora: new Date(OPT_IN.getTime() + 7 * 86_400_000),
      clipesProntos: 0,
      duracaoS: 45,
      appTrialEndsAt: new Date(OPT_IN.getTime() + 30 * 86_400_000),
    });
    expect(resultado.permitido).toBe(false);
    expect(resultado.motivo).toBe('dia_8');
    expect(resultado.oferta).toBe(true);
    expect(resultado.cobra).toBe(false);
    expect(resultado.appTrialLiberaWhatsapp).toBe(false);
    expect(resultado.appTrialAtivo).toBe(true);
  });

  it('mês pago libera o quarto jogo e segura o quinto', () => {
    const mesAte = new Date(OPT_IN.getTime() + 40 * 86_400_000);
    const quarto = avaliarGatingUi({
      optedInAt: OPT_IN,
      agora: new Date(OPT_IN.getTime() + 9 * 86_400_000),
      clipesProntos: 3,
      duracaoS: 1800,
      planoPago: 'mes',
      jogosMesUsados: 3,
      mesAte,
    });
    expect(quarto.permitido).toBe(true);
    expect(quarto.modo).toBe('mes');
    const quinto = avaliarGatingUi({
      optedInAt: OPT_IN,
      agora: new Date(OPT_IN.getTime() + 9 * 86_400_000),
      clipesProntos: 3,
      duracaoS: 1800,
      planoPago: 'mes',
      jogosMesUsados: 4,
      mesAte,
    });
    expect(quinto.permitido).toBe(false);
    expect(quinto.oferta).toBe(true);
    expect(quinto.checkout).toBe(false);
  });

  it('a tela fala com o técnico, sem código interno', () => {
    expect(motivoParaTecnico('dia_8')).toBe('Os 7 dias grátis acabaram');
    expect(motivoParaTecnico('plano_mes')).toBe('Plano do mês');
    expect(motivoParaTecnico('dia_8')).not.toContain('dia_8');
    expect(motivoParaTecnico('plano_mes')).not.toContain('plano_mes');
  });
});
