import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { after, before, beforeEach, describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { assinarCorpo } from './assinatura';
import { resetRelogio, definirRelogio, marcarJobFalhou, marcarJobPronto } from './estado';
import { resetClienteWhatsApp, obterClienteWhatsApp } from './mockCloudApi';
import { envelopeStatus, envelopeTexto, envelopeVideo } from './payload';
import { resetSequenciaJob, resetStore, obterStore } from './store';
import {
  NUMERO_HUMANO,
  TEXTO_FILMAR,
  TEXTO_OFERTA,
  TEXTO_OPT_IN_PEDIDO_SIM,
  TEXTO_RECEBIDO,
  TEXTO_SEM_SIM,
} from './defaults';
import whatsappRoutes from '../../routes/whatsapp.routes';

const APP_SECRET = 'test-app-secret-not-real';
const VERIFY_TOKEN = 'test-verify-token-not-real';
const PHONE = '5548999000111';
const OPT_IN = new Date('2026-12-01T12:00:00.000Z');

let server: Server;
let baseUrl = '';
let agora = OPT_IN;
const envAnterior: Record<string, string | undefined> = {};

function guardarEnv(chave: string) {
  envAnterior[chave] = process.env[chave];
}

async function subirServidor(): Promise<void> {
  const app = express();
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as typeof req & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );
  app.use('/api/whatsapp', whatsappRoutes);
  server = createServer(app);
  await new Promise<void>((resolveListen) => {
    server.listen(0, '127.0.0.1', () => resolveListen());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('porta do mock');
  baseUrl = `http://127.0.0.1:${addr.port}`;
}

async function get(path: string) {
  const res = await fetch(`${baseUrl}${path}`);
  const texto = await res.text();
  return { status: res.status, texto, headers: res.headers };
}

async function postWebhook(
  body: unknown,
  opts: { secret?: string; header?: string | null; raw?: string } = {}
) {
  const raw = opts.raw ?? JSON.stringify(body);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.header !== null) {
    headers['X-Hub-Signature-256'] =
      opts.header ?? assinarCorpo(Buffer.from(raw, 'utf8'), opts.secret ?? APP_SECRET);
  }
  const res = await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers,
    body: raw,
  });
  const texto = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(texto);
  } catch {
    json = texto;
  }
  return { status: res.status, json, texto };
}

describe('webhook WhatsApp Cloud API', () => {
  before(async () => {
    guardarEnv('WHATSAPP_APP_SECRET');
    guardarEnv('WHATSAPP_VERIFY_TOKEN');
    guardarEnv('WHATSAPP_TOKEN');
    guardarEnv('WHATSAPP_PHONE_NUMBER_ID');
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    process.env.WHATSAPP_VERIFY_TOKEN = VERIFY_TOKEN;
    process.env.WHATSAPP_TOKEN = '';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '';
    await subirServidor();
  });

  after(async () => {
    for (const [chave, valor] of Object.entries(envAnterior)) {
      if (valor === undefined) delete process.env[chave];
      else process.env[chave] = valor;
    }
    resetRelogio();
    await new Promise<void>((resolveClose, reject) => {
      server.close((err) => (err ? reject(err) : resolveClose()));
    });
  });

  beforeEach(() => {
    agora = OPT_IN;
    definirRelogio(() => agora);
    resetStore();
    resetSequenciaJob();
    resetClienteWhatsApp();
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    process.env.WHATSAPP_VERIFY_TOKEN = VERIFY_TOKEN;
  });

  test('GET hub challenge devolve o challenge em texto', async () => {
    const res = await get(
      `/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=desafio-meta-123`
    );
    assert.equal(res.status, 200);
    assert.equal(res.texto, 'desafio-meta-123');
  });

  test('GET com verify token errado recusa', async () => {
    const res = await get(
      '/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=x'
    );
    assert.equal(res.status, 403);
  });

  test('GET sem verify token configurado responde 503', async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = '';
    const res = await get(
      `/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=x`
    );
    assert.equal(res.status, 503);
  });

  test('POST sem assinatura recusa', async () => {
    const res = await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi' }), { header: null });
    assert.equal(res.status, 401);
    assert.equal(obterClienteWhatsApp().enviados.length, 0);
  });

  test('POST com assinatura inválida recusa', async () => {
    const res = await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi' }), {
      header: 'sha256=' + 'ab'.repeat(32),
    });
    assert.equal(res.status, 401);
  });

  test('POST sem app secret responde 503', async () => {
    process.env.WHATSAPP_APP_SECRET = '';
    const res = await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi' }));
    assert.equal(res.status, 503);
  });

  test('primeira mensagem pede o opt-in e ainda não liga o relógio', async () => {
    const res = await postWebhook(
      envelopeTexto({ de: PHONE, texto: 'Quero analisar um jogo do meu time.', wamid: 'wamid.1' })
    );
    assert.equal(res.status, 200);
    const vinculo = obterStore().vinculos.get(PHONE);
    assert.equal(vinculo?.optedInAt, null);
    assert.equal(obterClienteWhatsApp().enviados[0]?.texto, TEXTO_OPT_IN_PEDIDO_SIM);
    assert.match(TEXTO_OPT_IN_PEDIDO_SIM, /30 dias/);
    assert.match(TEXTO_OPT_IN_PEDIDO_SIM, /\(48\) 99148-6176/);
  });

  test('SIM grava opt-in e experiência de 7 dias; segundo SIM não prorroga', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.a' }));
    agora = new Date('2026-12-01T12:05:00.000Z');
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.b' }));
    const vinculo = obterStore().vinculos.get(PHONE);
    assert.ok(vinculo?.optedInAt);
    assert.equal(vinculo?.autorizouImagem, true);
    assert.equal(vinculo?.consentTextVersion, 'wa-experiencia-7d-1');
    assert.equal(
      vinculo?.experienciaAte?.toISOString(),
      new Date('2026-12-08T12:05:00.000Z').toISOString()
    );
    assert.equal(obterClienteWhatsApp().enviados.at(-1)?.texto, TEXTO_FILMAR);

    agora = new Date('2026-12-03T12:05:00.000Z');
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.c' }));
    assert.equal(
      obterStore().vinculos.get(PHONE)?.experienciaAte?.toISOString(),
      new Date('2026-12-08T12:05:00.000Z').toISOString()
    );
  });

  test('vídeo sem SIM é recusado e não cria job', async () => {
    const res = await postWebhook(
      envelopeVideo({ de: PHONE, mediaId: 'media-1', wamid: 'wamid.vid' })
    );
    assert.equal(res.status, 200);
    assert.equal(obterStore().jobs.size, 0);
    assert.equal(obterClienteWhatsApp().enviados[0]?.texto, TEXTO_SEM_SIM);
  });

  test('clipe dentro da cota vira job mock, sem download na Meta', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.1' }));
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.2' }));
    obterClienteWhatsApp().definirMidia({ id: 'media-ok', duracaoS: 45 });
    const res = await postWebhook(
      envelopeVideo({ de: PHONE, mediaId: 'media-ok', wamid: 'wamid.3' })
    );
    assert.equal(res.status, 200);
    assert.equal(obterStore().jobs.size, 1);
    assert.equal(obterClienteWhatsApp().enviados.at(-1)?.texto, TEXTO_RECEBIDO);
    assert.equal(obterClienteWhatsApp().downloadsTentados.length, 0);
    assert.equal(obterClienteWhatsApp().chamadasHttp.length, 0);
    assert.equal(obterStore().vinculos.get(PHONE)?.clipesProntos, 0);
  });

  test('três clipes prontos levam à oferta no quarto, sem cobrar', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.1' }));
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.2' }));
    for (let i = 1; i <= 3; i += 1) {
      const mediaId = `media-${i}`;
      obterClienteWhatsApp().definirMidia({ id: mediaId, duracaoS: 40 });
      await postWebhook(
        envelopeVideo({ de: PHONE, mediaId, wamid: `wamid.clip.${i}` })
      );
      const job = [...obterStore().jobs.values()].find((item) => item.mediaId === mediaId);
      assert.ok(job);
      await marcarJobPronto(job!.id, 0.4);
    }
    obterClienteWhatsApp().definirMidia({ id: 'media-4', duracaoS: 40 });
    await postWebhook(envelopeVideo({ de: PHONE, mediaId: 'media-4', wamid: 'wamid.clip.4' }));
    assert.equal(obterStore().vinculos.get(PHONE)?.clipesProntos, 3);
    assert.equal(obterClienteWhatsApp().enviados.at(-1)?.texto, TEXTO_OFERTA);
    assert.equal(obterStore().jobs.size, 3);
  });

  test('dia 8 recusa job novo e manda a oferta', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.1' }));
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.2' }));
    agora = new Date('2026-12-08T12:00:00.000Z');
    obterClienteWhatsApp().definirMidia({ id: 'media-tarde', duracaoS: 20 });
    await postWebhook(
      envelopeVideo({ de: PHONE, mediaId: 'media-tarde', wamid: 'wamid.dia8' })
    );
    assert.equal(obterStore().jobs.size, 0);
    assert.equal(obterClienteWhatsApp().enviados.at(-1)?.texto, TEXTO_OFERTA);
  });

  test('job que falha não consome clipe', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.1' }));
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.2' }));
    obterClienteWhatsApp().definirMidia({ id: 'media-falha', duracaoS: 20 });
    await postWebhook(
      envelopeVideo({ de: PHONE, mediaId: 'media-falha', wamid: 'wamid.f' })
    );
    const job = [...obterStore().jobs.values()][0];
    await marcarJobFalhou(job.id);
    assert.equal(obterStore().vinculos.get(PHONE)?.clipesProntos, 0);
    assert.equal(obterStore().vinculos.get(PHONE)?.jobEmAndamentoId, null);
  });

  test('clipe acima de 60 s fica fora da experiência', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.1' }));
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.2' }));
    obterClienteWhatsApp().definirMidia({ id: 'media-longo', duracaoS: 90 });
    await postWebhook(
      envelopeVideo({ de: PHONE, mediaId: 'media-longo', wamid: 'wamid.longo' })
    );
    assert.equal(obterStore().jobs.size, 0);
    assert.match(obterClienteWhatsApp().enviados.at(-1)?.texto || '', /60 segundos/);
  });

  test('teto de GPU por telefone dispara a oferta', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.1' }));
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'SIM', wamid: 'wamid.2' }));
    obterClienteWhatsApp().definirMidia({
      id: 'media-cara',
      duracaoS: 20,
      gpuUsdEstimado: 2.1,
    });
    await postWebhook(
      envelopeVideo({ de: PHONE, mediaId: 'media-cara', wamid: 'wamid.gpu' })
    );
    assert.equal(obterStore().jobs.size, 0);
    assert.equal(obterClienteWhatsApp().enviados.at(-1)?.texto, TEXTO_OFERTA);
  });

  test('wamid duplicado não processa de novo', async () => {
    const body = envelopeTexto({ de: PHONE, texto: 'oi', wamid: 'wamid.dup' });
    await postWebhook(body);
    await postWebhook(body);
    assert.equal(obterClienteWhatsApp().enviados.length, 1);
  });

  test('status da Meta responde 200 e não manda mensagem', async () => {
    const res = await postWebhook(envelopeStatus());
    assert.equal(res.status, 200);
    assert.equal(obterClienteWhatsApp().enviados.length, 0);
  });

  test('pedido de humano aponta para o 99148', async () => {
    await postWebhook(envelopeTexto({ de: PHONE, texto: 'humano', wamid: 'wamid.h' }));
    assert.match(obterClienteWhatsApp().enviados[0]?.texto || '', /\(48\) 99148-6176/);
    assert.equal(NUMERO_HUMANO, '(48) 99148-6176');
  });

  test('webhook no número humano não age como robô', async () => {
    const res = await postWebhook(
      envelopeTexto({
        de: PHONE,
        texto: 'oi',
        wamid: 'wamid.humano',
        displayPhoneNumber: '5548991486176',
      })
    );
    assert.equal(res.status, 200);
    assert.equal((res.json as { recusadoNumeroHumano?: boolean }).recusadoNumeroHumano, true);
    assert.equal(obterClienteWhatsApp().enviados.length, 0);
  });

  test('.env.example não traz secret real e o app monta a rota', () => {
    const exemplo = readFileSync(
      resolve(__dirname, '../../../../assistente-whatsapp/.env.example'),
      'utf8'
    );
    assert.match(exemplo, /WHATSAPP_APP_SECRET=\s*$/m);
    assert.match(exemplo, /WHATSAPP_VERIFY_TOKEN=\s*$/m);
    assert.match(exemplo, /WHATSAPP_TOKEN=\s*$/m);
    assert.match(exemplo, /WHATSAPP_PHONE_NUMBER_ID=\s*$/m);
    assert.doesNotMatch(exemplo, /EAA[A-Za-z0-9]/);
    const appSrc = readFileSync(resolve(__dirname, '../../app.ts'), 'utf8');
    assert.match(appSrc, /\/api\/whatsapp/);
    assert.match(appSrc, /rawBody/);
    const trial = readFileSync(resolve(__dirname, '../../config/env.ts'), 'utf8');
    assert.match(trial, /TRIAL_DURATION_DAYS: parseInt\(process.env.TRIAL_DURATION_DAYS \|\| '30'/);
  });
});
