import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { avaliarCota } from './cota';
import {
  APP_TRIAL_DIAS,
  BOT_COBRA,
  CLIPE_MAX_S,
  CLIPES_MAX,
  EXPERIENCIA_DIAS,
  GPU_TETO_USD_POR_TELEFONE,
  NUMERO_HUMANO,
  OFERTA_JOGO_BRL,
  OFERTA_MES_BRL,
  OPT_IN_VERSAO,
  TEXTO_OFERTA,
  TEXTO_OPT_IN,
  experienciaAte,
} from './defaults';

const OPT_IN = new Date('2026-12-01T12:00:00.000Z');

function ok(extra: Partial<Parameters<typeof avaliarCota>[0]> = {}) {
  return avaliarCota({
    optedInAt: OPT_IN,
    agora: new Date(OPT_IN.getTime() + 24 * 60 * 60 * 1000),
    autorizouImagem: true,
    clipesProntos: 0,
    gpuUsdGasto: 0,
    gpuUsdEstimado: 0.2,
    duracaoS: 45,
    ...extra,
  });
}

describe('defaults e cota da experiência WhatsApp', () => {
  test('os números batem com o plano e com o módulo Python', () => {
    assert.equal(EXPERIENCIA_DIAS, 7);
    assert.equal(CLIPES_MAX, 3);
    assert.equal(CLIPE_MAX_S, 60);
    assert.equal(GPU_TETO_USD_POR_TELEFONE, 2);
    assert.equal(OFERTA_JOGO_BRL, 49);
    assert.equal(OFERTA_MES_BRL, 149);
    assert.equal(APP_TRIAL_DIAS, 30);
    assert.equal(OPT_IN_VERSAO, 'wa-experiencia-7d-1');
    assert.equal(BOT_COBRA, false);
    assert.equal(NUMERO_HUMANO, '(48) 99148-6176');

    const py = readFileSync(
      resolve(__dirname, '../../../../assistente-whatsapp/defaults.py'),
      'utf8'
    );
    assert.match(py, /EXPERIENCIA_DIAS = 7/);
    assert.match(py, /CLIPES_MAX = 3/);
    assert.match(py, /CLIPE_MAX_S = 60/);
    assert.match(py, /GPU_TETO_USD_POR_TELEFONE = 2\.0/);
    assert.match(py, /APP_TRIAL_DIAS = 30/);
    assert.match(py, /BOT_COBRA = False/);
    assert.match(py, /NUMERO_HUMANO = "\(48\) 99148-6176"/);
  });

  test('opt-in cita os dois prazos e a oferta não cobra', () => {
    assert.match(TEXTO_OPT_IN, /7 dias/);
    assert.match(TEXTO_OPT_IN, /3 clipes/);
    assert.match(TEXTO_OPT_IN, /60 segundos/);
    assert.match(TEXTO_OPT_IN, /30 dias/);
    assert.match(TEXTO_OPT_IN, /R\$ 49/);
    assert.match(TEXTO_OPT_IN, /R\$ 149/);
    assert.match(TEXTO_OPT_IN, /não cobra/);
    assert.match(TEXTO_OPT_IN, /inclusive menores/);
    assert.match(TEXTO_OFERTA, /\(48\) 99148-6176/);
    assert.doesNotMatch(TEXTO_OFERTA, /Pix/);
  });

  test('experiência dura 7 dias a partir do opt-in', () => {
    assert.equal(
      experienciaAte(OPT_IN).toISOString(),
      new Date(OPT_IN.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
    );
  });

  test('clipe dentro da cota passa e o bot não cobra', () => {
    const resultado = ok();
    assert.equal(resultado.permitido, true);
    assert.equal(resultado.cobra, false);
    assert.equal(resultado.clipes_restantes, 2);
  });

  test('sem opt-in não há job', () => {
    const resultado = ok({ optedInAt: null });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.motivo, 'sem_opt_in');
  });

  test('quarto clipe recebe oferta sem cobrar', () => {
    const resultado = ok({ clipesProntos: 3 });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.oferta, true);
    assert.equal(resultado.cobra, false);
    assert.equal(resultado.texto, TEXTO_OFERTA);
    assert.equal(resultado.motivo, 'cota_clipes');
  });

  test('dia 8 recebe oferta', () => {
    const resultado = ok({
      agora: new Date(OPT_IN.getTime() + 7 * 24 * 60 * 60 * 1000),
    });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.motivo, 'dia_8');
    assert.equal(resultado.oferta, true);
    assert.equal(resultado.cobra, false);
  });

  test('jogo de 40 min fica fora da experiência', () => {
    const resultado = ok({ duracaoS: 61 });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.motivo, 'jogo_fora_da_experiencia');
    assert.equal(resultado.oferta, false);
  });

  test('teto de dois dólares por telefone', () => {
    const resultado = ok({ gpuUsdGasto: 1.9, gpuUsdEstimado: 0.2 });
    assert.equal(resultado.permitido, false);
    assert.equal(resultado.motivo, 'teto_gpu');
    assert.equal(resultado.oferta, true);
  });

  test('job falhou não consome clipe', () => {
    const resultado = ok({ jobFalhou: true, clipesProntos: 2 });
    assert.equal(resultado.permitido, true);
    assert.equal(resultado.consome_clipe, false);
    assert.equal(resultado.clipes_restantes, 1);
  });
});
