import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { cli } from '../detector-para-scout';
import {
  ANOTACAO_VERSAO,
  CSV_JOGADORES_CABECALHO,
  CSV_TIMES_CABECALHO,
  DetectorContratoError,
  EVENTOS_POR_COR,
  MODELO,
  POSSE_MIN_FRAMES,
  POSSE_REGRA,
  RASTREADOR,
  TRACK_CAMPOS,
  anotacaoJson,
  converterDetectorParaScout,
  jogadoresCsv,
  possePercentual,
  timesCsv,
} from './converter';

const contracts = path.join(__dirname, '../../contracts');

function detector(tracks: unknown[], extra: Record<string, unknown> = {}) {
  return {
    versao: 'scout21.detector.v1',
    detector: {
      modelo: MODELO,
      rastreador: RASTREADOR,
      posse_regra: POSSE_REGRA,
      posse_min_frames: POSSE_MIN_FRAMES,
      eventos_por_cor_camisa: [...EVENTOS_POR_COR],
      video_id: 'video-teste',
    },
    tempo_bola_s: 100,
    ...extra,
    tracks,
  };
}

describe('contrato do detector', () => {
  test('o schema lista os campos da track e a regra da demo', () => {
    const schema = JSON.parse(fs.readFileSync(path.join(contracts, 'detector-entrega.v1.schema.json'), 'utf8'));
    assert.deepEqual(Object.keys(schema.$defs.track.properties).sort(), [...TRACK_CAMPOS].sort());
    assert.equal(schema.properties.detector.properties.modelo.const, 'RT-DETRv2');
    assert.equal(schema.properties.detector.properties.rastreador.const, 'ByteTrack');
    assert.equal(schema.properties.detector.properties.posse_regra.const, 'jogador_mais_proximo_da_bola');
    assert.equal(schema.properties.detector.properties.posse_min_frames.const, 5);
    assert.deepEqual(schema.properties.detector.properties.eventos_por_cor_camisa.items.enum.sort(), [
      'desarme',
      'disputa',
      'troca',
    ]);
  });

  test('a anotação declara os mesmos campos que o conversor escreve', () => {
    const schema = JSON.parse(fs.readFileSync(path.join(contracts, 'scout-anotacao-video.v1.schema.json'), 'utf8'));
    const anotacao = converterDetectorParaScout(detector([]));
    assert.deepEqual(Object.keys(anotacao).sort(), schema.required.sort());
    assert.deepEqual(Object.keys(schema.$defs.jogador.properties).sort(), [
      'confianca',
      'cor_camisa',
      'desarmes',
      'disputas',
      'n_posses',
      'numero_camisa',
      'passes',
      'posse_s',
      'rotulo',
      'time',
      'track_id',
      'trocas',
    ]);
    assert.equal(schema.properties.app.properties.estatisticas.const, null);
  });
});

describe('conversão sem inventar número', () => {
  test('passe vazio continua vazio e o desarme não é partido em subtipo', () => {
    const anotacao = converterDetectorParaScout(
      detector([
        {
          track_id: 1,
          time: 'azul',
          rotulo: 'azul-1',
          cor_camisa: 'azul',
          numero_camisa: 7,
          confianca: 0.5,
          posse_s: 10,
          n_posses: 2,
          passes: null,
          trocas: 1,
          desarmes: 0,
          disputas: 1,
        },
        {
          track_id: '2',
          time: 'branco',
          confianca: 0.9,
          posse_s: 30,
          n_posses: 2,
          trocas: 1,
          desarmes: 1,
          disputas: 0,
        },
      ], { equipe_nossa: 'azul' })
    );

    assert.equal(anotacao.versao, ANOTACAO_VERSAO);
    assert.equal(anotacao.jogadores[0].passes, null);
    assert.equal(anotacao.jogadores[1].passes, null);
    assert.equal(anotacao.times[0].passes, null);
    assert.equal(anotacao.times[1].passes, null);
    assert.equal(anotacao.times[0].desarmes, 0);
    assert.equal(anotacao.times[1].desarmes, 1);
    assert.equal(anotacao.avisos.length, 0);
    assert.equal(anotacao.app.estatisticas, null);

    const json = anotacaoJson(anotacao);
    assert.equal(json.includes('passesCorretos'), false);
    assert.equal(json.includes('passesErrados'), false);
    assert.equal(json.includes('desarmesComBola'), false);
    assert.equal(json.includes('desarmes_com_bola'), false);
    assert.equal(json.includes('tacklesWithBall'), false);
    assert.equal(json.includes('"passes": 0'), false);

    const csv = jogadoresCsv(anotacao);
    assert.equal(csv.startsWith(`${CSV_JOGADORES_CABECALHO}\n`), true);
    assert.equal(csv.includes('1;azul;azul-1;7;azul;0,5;10;2;;1;0;1\n'), true);
    assert.equal(csv.includes('2;branco;;;;0,9;30;2;;1;1;0\n'), true);
  });

  test('posse % sai da soma das posses, não do tempo de bola', () => {
    const anotacao = converterDetectorParaScout(
      detector(
        [
          { track_id: 1, time: 'azul', posse_s: 10, n_posses: 1, passes: null, trocas: 0, desarmes: 0, disputas: 0 },
          { track_id: 2, time: 'branco', posse_s: 30, n_posses: 1, passes: null, trocas: 0, desarmes: 0, disputas: 0 },
        ],
        { equipe_nossa: 'azul', tempo_bola_s: 100 }
      )
    );

    assert.equal(anotacao.tempo_bola_s, 100);
    assert.equal(anotacao.times[0].posse_s, 10);
    assert.equal(anotacao.times[1].posse_s, 30);
    assert.equal(anotacao.times[0].posse_pct, 25);
    assert.equal(anotacao.times[1].posse_pct, 75);
    assert.equal(anotacao.times[0].posse_pct, possePercentual(10, 40));
    assert.deepEqual(anotacao.app.lineup, {
      possessionSecondsWith: 10,
      possessionSecondsWithout: 30,
    });
    assert.equal(timesCsv(anotacao).split('\n')[0], CSV_TIMES_CABECALHO);
    assert.equal(timesCsv(anotacao).includes('azul;1;10;25;1;;0;0;0'), true);
  });

  test('três partes iguais ficam em 33,3 e a última não é ajustada para fechar 100', () => {
    const anotacao = converterDetectorParaScout(
      detector([
        { track_id: 'a', time: 'azul', posse_s: 1 },
        { track_id: 'b', time: 'branco', posse_s: 1 },
        { track_id: 'c', time: 'verde', posse_s: 1 },
      ])
    );
    assert.deepEqual(
      anotacao.times.map((row) => row.posse_pct),
      [33.3, 33.3, 33.3]
    );
    assert.equal(anotacao.app.lineup.possessionSecondsWith, null);
    assert.equal(anotacao.app.lineup.possessionSecondsWithout, null);
  });

  test('o lineup do app usa o segundo inteiro, a tabela guarda o valor do detector', () => {
    const anotacao = converterDetectorParaScout(
      detector(
        [
          { track_id: 1, time: 'azul', posse_s: 10.9 },
          { track_id: 2, time: 'branco', posse_s: 0.2 },
        ],
        { equipe_nossa: 'azul' }
      )
    );
    assert.equal(anotacao.times[0].posse_s, 10.9);
    assert.equal(anotacao.times[0].posse_pct, 98.2);
    assert.equal(anotacao.times[1].posse_pct, 1.8);
    assert.deepEqual(anotacao.app.lineup, {
      possessionSecondsWith: 10,
      possessionSecondsWithout: 0,
    });
  });

  test('posse incompleta não vira zero nem percentual', () => {
    const anotacao = converterDetectorParaScout(
      detector(
        [
          { track_id: 1, time: 'azul', posse_s: 10, passes: 4 },
          { track_id: 2, time: 'azul' },
          { track_id: 3, time: 'branco', posse_s: 5, passes: 1 },
        ],
        { equipe_nossa: 'azul' }
      )
    );
    assert.equal(anotacao.times[0].posse_s, null);
    assert.equal(anotacao.times[0].posse_pct, null);
    assert.equal(anotacao.times[1].posse_s, 5);
    assert.equal(anotacao.times[1].posse_pct, null);
    assert.equal(anotacao.times[0].passes, null);
    assert.equal(anotacao.times[1].passes, 1);
    assert.equal(anotacao.app.lineup.possessionSecondsWith, null);
    assert.equal(anotacao.avisos.some((aviso) => aviso.includes('posse_s ausente nas tracks 2')), true);
    assert.equal(anotacao.avisos.some((aviso) => aviso.includes('passes ausente nas tracks 2')), true);
    assert.equal(anotacao.avisos.some((aviso) => aviso.includes('Posse incompleta')), true);
  });

  test('soma zero de posse não fabrica percentual', () => {
    const anotacao = converterDetectorParaScout(
      detector(
        [
          { track_id: 1, time: 'azul', posse_s: 0, passes: 0 },
          { track_id: 2, time: 'branco', posse_s: 0, passes: 0 },
        ],
        { equipe_nossa: 'azul' }
      )
    );
    assert.equal(anotacao.times[0].posse_s, 0);
    assert.equal(anotacao.times[0].posse_pct, null);
    assert.equal(anotacao.times[0].passes, 0);
    assert.deepEqual(anotacao.app.lineup, {
      possessionSecondsWith: 0,
      possessionSecondsWithout: 0,
    });
  });

  test('lista vazia não cria time nem estatística', () => {
    const anotacao = converterDetectorParaScout(detector([]));
    assert.deepEqual(anotacao.jogadores, []);
    assert.deepEqual(anotacao.times, []);
    assert.equal(anotacao.tempo_bola_s, 100);
    assert.deepEqual(anotacao.app.lineup, {
      possessionSecondsWith: null,
      possessionSecondsWithout: null,
    });
  });

  test('rótulo com ponto e vírgula sai entre aspas no CSV', () => {
    const anotacao = converterDetectorParaScout(
      detector([{ track_id: 1, time: 'azul', rotulo: 'ala;esquerda', posse_s: 1 }])
    );
    assert.equal(jogadoresCsv(anotacao).includes('1;azul;"ala;esquerda"'), true);
  });
});

describe('rejeição do contrato', () => {
  test('equipe nossa que não está nas tracks não recebe segundos de posse', () => {
    const anotacao = converterDetectorParaScout(
      detector([{ track_id: 1, time: 'azul', posse_s: 4 }], { equipe_nossa: 'vermelho' })
    );
    assert.equal(anotacao.times[0].posse_pct, 100);
    assert.equal(anotacao.app.lineup.possessionSecondsWith, null);
    assert.equal(anotacao.app.lineup.possessionSecondsWithout, null);
    assert.equal(anotacao.avisos.some((aviso) => aviso.includes('vermelho')), true);
  });

  test('não aceita outro modelo, track repetida, confiança em percentual nem campo extra', () => {
    const outroModelo = detector([{ track_id: 1, time: 'azul' }]);
    (outroModelo.detector as { modelo: string }).modelo = 'yolo';
    assert.throws(() => converterDetectorParaScout(outroModelo), (error: unknown) => {
      assert.ok(error instanceof DetectorContratoError);
      assert.equal(error.erros.some((item) => item.includes('RT-DETRv2')), true);
      return true;
    });

    const repetida = detector([
      { track_id: 7, time: 'azul' },
      { track_id: '7', time: 'branco' },
    ]);
    assert.throws(() => converterDetectorParaScout(repetida), (error: unknown) => {
      assert.ok(error instanceof DetectorContratoError);
      assert.equal(error.erros.some((item) => item.includes('track_id repetido: 7')), true);
      return true;
    });

    assert.throws(
      () => converterDetectorParaScout(detector([{ track_id: 1, time: 'azul', confianca: 82 }])),
      (error: unknown) => {
        assert.ok(error instanceof DetectorContratoError);
        assert.equal(error.erros.some((item) => item.includes('confianca')), true);
        return true;
      }
    );

    assert.throws(
      () => converterDetectorParaScout(detector([{ track_id: 1, time: 'azul', gols: 3 }])),
      (error: unknown) => {
        assert.ok(error instanceof DetectorContratoError);
        assert.equal(error.erros.some((item) => item.includes('gols')), true);
        return true;
      }
    );
  });

  test('passe fracionário não é arredondado para inteiro', () => {
    assert.throws(
      () => converterDetectorParaScout(detector([{ track_id: 1, time: 'azul', passes: 1.5 }])),
      (error: unknown) => {
        assert.ok(error instanceof DetectorContratoError);
        assert.equal(error.erros.some((item) => item.includes('passes')), true);
        return true;
      }
    );
  });
});

describe('script de arquivo', () => {
  test('grava JSON e os dois CSV e não grava quando o contrato falha', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scout-detector-'));
    const entrada = path.join(dir, 'entrega.json');
    fs.writeFileSync(
      entrada,
      JSON.stringify(
        detector(
          [
            { track_id: 1, time: 'azul', posse_s: 10, passes: null },
            { track_id: 2, time: 'branco', posse_s: 30, passes: null },
          ],
          { equipe_nossa: 'azul' }
        )
      )
    );
    const out = path.join(dir, 'saida');
    const ruim = path.join(dir, 'ruim.json');
    fs.writeFileSync(ruim, JSON.stringify({ versao: 'outra' }));
    const logs: string[] = [];
    const originalOut = process.stdout.write;
    const originalErr = process.stderr.write;
    process.stdout.write = ((chunk: string | Uint8Array) => {
      logs.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    process.stderr.write = (() => true) as typeof process.stderr.write;
    let codigoRuim = 0;
    try {
      assert.equal(cli([entrada, '--out', out]), 0);
      codigoRuim = cli([ruim, '--out', out]);
    } finally {
      process.stdout.write = originalOut;
      process.stderr.write = originalErr;
    }
    assert.equal(codigoRuim, 1);
    const anotacao = JSON.parse(fs.readFileSync(path.join(out, 'entrega.anotacao.json'), 'utf8'));
    assert.equal(anotacao.times[0].posse_pct, 25);
    assert.equal(anotacao.times[1].posse_pct, 75);
    assert.equal(fs.readFileSync(path.join(out, 'entrega.jogadores.csv'), 'utf8').includes(';;'), true);
    assert.equal(fs.existsSync(path.join(out, 'entrega.times.csv')), true);
    assert.equal(logs.some((line) => line.includes('entrega.anotacao.json')), true);
    assert.equal(fs.existsSync(path.join(out, 'ruim.anotacao.json')), false);
  });
});
