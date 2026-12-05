/**
 * Converte o JSON do detector (ferramenta Google/Kaggle) para a anotação
 * de scout do Scout 21: tabela por jogador, totais por time com posse %,
 * em JSON e CSV.
 *
 * Não baixa vídeo, não roda modelo e não grava no banco.
 * CSV com separador `;` e decimal em vírgula. Célula vazia = não medido.
 *
 * Uso:
 *   npx tsx scripts/detector-para-scout.ts entrada.json
 *   npx tsx scripts/detector-para-scout.ts entrada.json --out diretorio
 */

import fs from 'fs';
import path from 'path';
import {
  anotacaoJson,
  converterDetectorParaScout,
  DetectorContratoError,
  jogadoresCsv,
  timesCsv,
} from './detectorScout/converter';

export function cli(argv: string[]): number {
  const outFlag = argv.indexOf('--out');
  if (outFlag >= 0 && (argv[outFlag + 1] === undefined || argv[outFlag + 1].startsWith('--'))) {
    process.stderr.write(
      'Uso: npx tsx scripts/detector-para-scout.ts <entrega.json> [--out diretorio]\n'
    );
    return 1;
  }
  const posicionais = argv.filter((arg, index) => arg !== '--out' && (outFlag < 0 || index !== outFlag + 1));
  if (posicionais.length !== 1) {
    process.stderr.write(
      'Uso: npx tsx scripts/detector-para-scout.ts <entrega.json> [--out diretorio]\n'
    );
    return 1;
  }

  const entrada = path.resolve(posicionais[0]);
  const saidaDir = path.resolve(outFlag >= 0 ? argv[outFlag + 1] : path.dirname(entrada));
  let bruto: unknown;
  try {
    bruto = JSON.parse(fs.readFileSync(entrada, 'utf8'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Não foi possível ler o JSON: ${message}\n`);
    return 1;
  }

  let anotacao;
  try {
    anotacao = converterDetectorParaScout(bruto);
  } catch (error) {
    if (error instanceof DetectorContratoError) {
      process.stderr.write(`${error.erros.join('\n')}\n`);
      return 1;
    }
    throw error;
  }

  fs.mkdirSync(saidaDir, { recursive: true });
  const stem = path.basename(entrada, path.extname(entrada));
  const arquivos = [
    [`${stem}.anotacao.json`, anotacaoJson(anotacao)],
    [`${stem}.jogadores.csv`, jogadoresCsv(anotacao)],
    [`${stem}.times.csv`, timesCsv(anotacao)],
  ] as const;
  for (const [nome, conteudo] of arquivos) {
    const destino = path.join(saidaDir, nome);
    fs.writeFileSync(destino, conteudo, 'utf8');
    process.stdout.write(`${destino}\n`);
  }
  return 0;
}

if (require.main === module) {
  process.exit(cli(process.argv.slice(2)));
}
