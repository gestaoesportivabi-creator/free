import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  APP_TRIAL_DIAS,
  BOT_COBRA,
  EXPERIENCIA_DIAS,
  OFERTA_JOGO_BRL,
  OFERTA_MES_BRL,
  avaliarAcesso,
  catalogoCobranca,
  checkoutBloqueado,
} from '../src/services/whatsappVideoCobranca';

const OPT_IN = new Date('2026-12-01T12:00:00.000Z');

function avaliar(extra: Record<string, unknown> = {}) {
  return avaliarAcesso({
    optedInAt: OPT_IN,
    agora: new Date(OPT_IN.getTime() + 86_400_000),
    autorizouImagem: true,
    clipesProntos: 0,
    gpuUsdGasto: 0,
    gpuUsdEstimado: 0.2,
    duracaoS: 45,
    ...extra,
  } as Parameters<typeof avaliarAcesso>[0]);
}

describe('cobrança WhatsApp dia 8 (rascunho)', () => {
  it('catálogo: 7 dias no WhatsApp, 30 no app, R$ 49 e R$ 149, bot não cobra', () => {
    const catalogo = catalogoCobranca();
    assert.equal(catalogo.experiencia_dias, 7);
    assert.equal(catalogo.app_trial_dias, 30);
    assert.equal(EXPERIENCIA_DIAS, 7);
    assert.equal(APP_TRIAL_DIAS, 30);
    assert.equal(OFERTA_JOGO_BRL, 49);
    assert.equal(OFERTA_MES_BRL, 149);
    assert.equal(BOT_COBRA, false);
    assert.equal(catalogo.bot_cobra, false);
    assert.equal(catalogo.stripe_live, false);
    assert.equal(catalogo.checkout, false);
    assert.equal(catalogo.scout_subscriptions, 'intocado');
    const jogo = catalogo.planos.find((p) => p.id === 'jogo');
    const mes = catalogo.planos.find((p) => p.id === 'mes');
    assert.equal(jogo?.preco_brl, 49);
    assert.equal(mes?.preco_brl, 149);
  });

  it('checkout devolve 503 e não liga Stripe', () => {
    const bloqueio = checkoutBloqueado();
    assert.equal(bloqueio.enabled, false);
    assert.equal(bloqueio.status, 503);
    assert.equal(bloqueio.stripe_live, false);
  });

  it('clipe na experiência passa sem cobrar', () => {
    const resultado = avaliar();
    assert.equal(resultado.permitido, true);
    assert.equal(resultado.modo, 'experiencia');
    assert.equal(resultado.cobra, false);
  });

  it('dia 8 oferece e o trial do app não libera o WhatsApp', () => {
    const resultado = avaliar({
      agora: new Date(OPT_IN.getTime() + 7 * 86_400_000),
      appTrialEndsAt: new Date(OPT_IN.getTime() + 30 * 86_400_000),
    });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.motivo, 'dia_8');
    assert.equal(resultado.oferta, true);
    assert.equal(resultado.cobra, false);
    assert.equal(resultado.app_trial_libera_whatsapp, false);
  });

  it('jogo de 40 min sem pagamento pede upgrade', () => {
    const resultado = avaliar({ duracaoS: 1200 });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.motivo, 'jogo_pago');
    assert.equal(resultado.oferta, true);
  });

  it('mês marcado pago libera jogo e o quinto pede avulso', () => {
    const direito = {
      plano: 'mes',
      marcado_pago: true,
      jogos_mes_usados: 3,
      jogos_avulsos_restantes: 0,
      mes_ate: new Date(OPT_IN.getTime() + 40 * 86_400_000).toISOString(),
    };
    const quarto = avaliar({
      agora: new Date(OPT_IN.getTime() + 9 * 86_400_000),
      duracaoS: 1800,
      direito,
    });
    assert.equal(quarto.permitido, true);
    assert.equal(quarto.modo, 'mes');
    const quinto = avaliar({
      agora: new Date(OPT_IN.getTime() + 9 * 86_400_000),
      duracaoS: 1800,
      direito: { ...direito, jogos_mes_usados: 4 },
    });
    assert.equal(quinto.permitido, false);
    assert.equal(quinto.motivo, 'mes_esgotado');
    assert.equal(quinto.cobra, false);
  });

  it('serviço não importa Prisma nem Stripe', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/services/whatsappVideoCobranca.ts'),
      'utf8'
    );
    assert.doesNotMatch(src, /from ['"]@prisma/);
    assert.doesNotMatch(src, /from ['"]stripe['"]/);
    assert.doesNotMatch(src, /process\.env\.DATABASE_URL/);
    const rotas = readFileSync(
      join(process.cwd(), 'src/routes/whatsappVideo.routes.ts'),
      'utf8'
    );
    assert.doesNotMatch(rotas, /from ['"]@prisma/);
    assert.match(rotas, /checkoutBloqueado/);
  });

  it('SQL ilustrativo fica fora de migrations', () => {
    const sql = readFileSync(
      join(process.cwd(), '../assistente-whatsapp/sql/whatsapp-video-cobranca.ilustrativo.sql'),
      'utf8'
    );
    assert.match(sql, /ILUSTRATIVO/);
    assert.match(sql, /Não aplicar/);
    assert.doesNotMatch(sql, /ALTER TABLE scout_subscriptions/);
  });
});
