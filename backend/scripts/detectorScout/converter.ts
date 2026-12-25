/**
 * Converte a entrega do detector (Google/Kaggle) na anotação de scout.
 * Não detecta jogador, não lê vídeo e não grava em jogos_estatisticas_*.
 *
 * Posse % = parcela / soma, 1 casa, igual a possessionShare no Scout Coletivo
 * (Math.round(x * 1000) / 10). Passe null continua null.
 * O CSV usa `;` e vírgula decimal. Célula vazia = não medido; zero = medido.
 */

export const DETECTOR_VERSAO = 'scout21.detector.v1';
export const ANOTACAO_VERSAO = 'scout21.anotacao-video.v1';
export const MODELO = 'RT-DETRv2';
export const RASTREADOR = 'ByteTrack';
export const POSSE_REGRA = 'jogador_mais_proximo_da_bola';
export const POSSE_MIN_FRAMES = 5;
export const EVENTOS_POR_COR = ['troca', 'desarme', 'disputa'] as const;

export const TRACK_CAMPOS = [
  'track_id',
  'time',
  'cor_camisa',
  'numero_camisa',
  'rotulo',
  'confianca',
  'posse_s',
  'n_posses',
  'passes',
  'trocas',
  'desarmes',
  'disputas',
] as const;

const CONTAGENS = ['n_posses', 'passes', 'trocas', 'desarmes', 'disputas'] as const;
type Contagem = (typeof CONTAGENS)[number];

const CAMPOS_RAIZ = ['versao', 'detector', 'tempo_bola_s', 'equipe_nossa', 'tracks'] as const;
const CAMPOS_DETECTOR = [
  'modelo',
  'rastreador',
  'posse_regra',
  'posse_min_frames',
  'eventos_por_cor_camisa',
  'video_id',
  'fps',
] as const;

export class DetectorContratoError extends Error {
  readonly erros: string[];

  constructor(erros: string[]) {
    super(erros.join('\n'));
    this.name = 'DetectorContratoError';
    this.erros = erros;
  }
}

export interface TrackNorm {
  track_id: string;
  time: string;
  cor_camisa: string | null;
  numero_camisa: number | null;
  rotulo: string | null;
  confianca: number | null;
  posse_s: number | null;
  n_posses: number | null;
  passes: number | null;
  trocas: number | null;
  desarmes: number | null;
  disputas: number | null;
}

export interface JogadorAnotacao {
  track_id: string;
  time: string;
  rotulo: string | null;
  numero_camisa: number | null;
  cor_camisa: string | null;
  confianca: number | null;
  posse_s: number | null;
  n_posses: number | null;
  passes: number | null;
  trocas: number | null;
  desarmes: number | null;
  disputas: number | null;
}

export interface TimeAnotacao {
  time: string;
  n_tracks: number;
  posse_s: number | null;
  posse_pct: number | null;
  n_posses: number | null;
  passes: number | null;
  trocas: number | null;
  desarmes: number | null;
  disputas: number | null;
}

export interface ScoutAnotacaoVideo {
  versao: typeof ANOTACAO_VERSAO;
  origem: 'detector';
  fonte: {
    modelo: typeof MODELO;
    rastreador: typeof RASTREADOR;
    posse_regra: typeof POSSE_REGRA;
    posse_min_frames: typeof POSSE_MIN_FRAMES;
  };
  video_id: string | null;
  tempo_bola_s: number | null;
  equipe_nossa: string | null;
  avisos: string[];
  jogadores: JogadorAnotacao[];
  times: TimeAnotacao[];
  app: {
    lineup: {
      possessionSecondsWith: number | null;
      possessionSecondsWithout: number | null;
    };
    estatisticas: null;
  };
}

interface EntregaNorm {
  video_id: string | null;
  tempo_bola_s: number | null;
  equipe_nossa: string | null;
  tracks: TrackNorm[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function chavesExtras(obj: Record<string, unknown>, permitidas: readonly string[]): string[] {
  return Object.keys(obj).filter((key) => !permitidas.includes(key));
}

function textoOpcional(
  erros: string[],
  obj: Record<string, unknown>,
  campo: string,
  onde: string,
  max: number
): string | null {
  if (!Object.prototype.hasOwnProperty.call(obj, campo) || obj[campo] === null) return null;
  const value = obj[campo];
  if (typeof value !== 'string' || value.trim() === '' || value !== value.trim() || value.length > max) {
    erros.push(`${onde}.${campo} deve ser texto de 1 a ${max} caracteres, sem espaço nas pontas, ou null.`);
    return null;
  }
  return value;
}

function contagemOpcional(
  erros: string[],
  obj: Record<string, unknown>,
  campo: string,
  onde: string
): number | null {
  if (!Object.prototype.hasOwnProperty.call(obj, campo) || obj[campo] === null) return null;
  const value = obj[campo];
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    erros.push(`${onde}.${campo} deve ser inteiro ≥ 0 ou null. Campo omitido também significa não medido; zero é medido.`);
    return null;
  }
  return value;
}

function segundosOpcional(
  erros: string[],
  obj: Record<string, unknown>,
  campo: string,
  onde: string
): number | null {
  if (!Object.prototype.hasOwnProperty.call(obj, campo) || obj[campo] === null) return null;
  const value = obj[campo];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    erros.push(`${onde}.${campo} deve ser número ≥ 0 ou null.`);
    return null;
  }
  return value;
}

function validarTrack(raw: unknown, index: number, erros: string[]): TrackNorm | null {
  const onde = `tracks[${index}]`;
  if (!isObject(raw)) {
    erros.push(`${onde} deve ser um objeto.`);
    return null;
  }
  const extras = chavesExtras(raw, TRACK_CAMPOS);
  if (extras.length > 0) {
    erros.push(`${onde} tem campo fora do contrato: ${extras.join(', ')}.`);
  }
  if (!Object.prototype.hasOwnProperty.call(raw, 'track_id')) {
    erros.push(`${onde}.track_id é obrigatório.`);
  }
  let trackId = '';
  const id = raw.track_id;
  if (typeof id === 'number' && Number.isSafeInteger(id) && id >= 0) {
    trackId = String(id);
  } else if (typeof id === 'string' && id.trim() !== '' && id === id.trim() && id.length <= 64) {
    trackId = id;
  } else if (Object.prototype.hasOwnProperty.call(raw, 'track_id')) {
    erros.push(`${onde}.track_id deve ser inteiro ≥ 0 ou texto de 1 a 64 caracteres.`);
  }

  let time = '';
  if (typeof raw.time !== 'string' || raw.time.trim() === '' || raw.time !== raw.time.trim() || raw.time.length > 64) {
    erros.push(`${onde}.time deve ser o identificador do time, texto de 1 a 64 caracteres, sem espaço nas pontas.`);
  } else {
    time = raw.time;
  }

  const numero = raw.numero_camisa;
  let numeroCamisa: number | null = null;
  if (Object.prototype.hasOwnProperty.call(raw, 'numero_camisa') && numero !== null && numero !== undefined) {
    if (typeof numero !== 'number' || !Number.isSafeInteger(numero) || numero < 0 || numero > 99) {
      erros.push(`${onde}.numero_camisa deve ser inteiro de 0 a 99 ou null.`);
    } else {
      numeroCamisa = numero;
    }
  }

  const confiancaRaw = raw.confianca;
  let confianca: number | null = null;
  if (Object.prototype.hasOwnProperty.call(raw, 'confianca') && confiancaRaw !== null && confiancaRaw !== undefined) {
    if (typeof confiancaRaw !== 'number' || !Number.isFinite(confiancaRaw) || confiancaRaw < 0 || confiancaRaw > 1) {
      erros.push(`${onde}.confianca deve ser um número de 0 a 1 ou null.`);
    } else {
      confianca = confiancaRaw;
    }
  }

  return {
    track_id: trackId,
    time,
    cor_camisa: textoOpcional(erros, raw, 'cor_camisa', onde, 64),
    numero_camisa: numeroCamisa,
    rotulo: textoOpcional(erros, raw, 'rotulo', onde, 120),
    confianca,
    posse_s: segundosOpcional(erros, raw, 'posse_s', onde),
    n_posses: contagemOpcional(erros, raw, 'n_posses', onde),
    passes: contagemOpcional(erros, raw, 'passes', onde),
    trocas: contagemOpcional(erros, raw, 'trocas', onde),
    desarmes: contagemOpcional(erros, raw, 'desarmes', onde),
    disputas: contagemOpcional(erros, raw, 'disputas', onde),
  };
}

export function validarDetector(input: unknown): EntregaNorm {
  const erros: string[] = [];
  if (!isObject(input)) {
    throw new DetectorContratoError(['A entrega do detector deve ser um objeto JSON.']);
  }
  const extras = chavesExtras(input, CAMPOS_RAIZ);
  if (extras.length > 0) {
    erros.push(`Campo fora do contrato: ${extras.join(', ')}.`);
  }
  if (input.versao !== DETECTOR_VERSAO) {
    erros.push(`versao deve ser "${DETECTOR_VERSAO}".`);
  }
  if (!isObject(input.detector)) {
    erros.push('detector é obrigatório e deve ser um objeto.');
  } else {
    const detExtras = chavesExtras(input.detector, CAMPOS_DETECTOR);
    if (detExtras.length > 0) {
      erros.push(`detector tem campo fora do contrato: ${detExtras.join(', ')}.`);
    }
    if (input.detector.modelo !== MODELO) erros.push(`detector.modelo deve ser "${MODELO}".`);
    if (input.detector.rastreador !== RASTREADOR) erros.push(`detector.rastreador deve ser "${RASTREADOR}".`);
    if (input.detector.posse_regra !== POSSE_REGRA) {
      erros.push(`detector.posse_regra deve ser "${POSSE_REGRA}".`);
    }
    if (input.detector.posse_min_frames !== POSSE_MIN_FRAMES) {
      erros.push(`detector.posse_min_frames deve ser ${POSSE_MIN_FRAMES}.`);
    }
    const eventos = input.detector.eventos_por_cor_camisa;
    const esperado = [...EVENTOS_POR_COR].sort().join(',');
    const recebido = Array.isArray(eventos)
      ? [...eventos].map((item) => String(item)).sort().join(',')
      : '';
    if (recebido !== esperado) {
      erros.push('detector.eventos_por_cor_camisa deve ser exatamente ["troca", "desarme", "disputa"].');
    }
    textoOpcional(erros, input.detector, 'video_id', 'detector', 512);
    if (Object.prototype.hasOwnProperty.call(input.detector, 'fps') && input.detector.fps !== null) {
      const fps = input.detector.fps;
      if (typeof fps !== 'number' || !Number.isFinite(fps) || fps <= 0) {
        erros.push('detector.fps deve ser um número > 0 ou null.');
      }
    }
  }

  let tempoBola: number | null = null;
  if (Object.prototype.hasOwnProperty.call(input, 'tempo_bola_s')) {
    tempoBola = segundosOpcional(erros, input, 'tempo_bola_s', 'raiz');
  }
  let equipeNossa: string | null = null;
  if (Object.prototype.hasOwnProperty.call(input, 'equipe_nossa')) {
    equipeNossa = textoOpcional(erros, input, 'equipe_nossa', 'raiz', 64);
  }

  const tracks: TrackNorm[] = [];
  if (!Array.isArray(input.tracks)) {
    erros.push('tracks deve ser uma lista.');
  } else {
    const vistos = new Set<string>();
    input.tracks.forEach((item, index) => {
      const track = validarTrack(item, index, erros);
      if (!track || track.track_id === '') return;
      if (vistos.has(track.track_id)) {
        erros.push(`track_id repetido: ${track.track_id}.`);
        return;
      }
      vistos.add(track.track_id);
      if (track.time !== '') tracks.push(track);
    });
  }

  if (erros.length > 0) throw new DetectorContratoError(erros);

  const detector = input.detector as Record<string, unknown>;
  const videoId = typeof detector.video_id === 'string' ? detector.video_id : null;
  return {
    video_id: videoId,
    tempo_bola_s: tempoBola,
    equipe_nossa: equipeNossa,
    tracks,
  };
}

/** Mesma casa decimal de possessionShare no frontend. */
export function possePercentual(parte: number, total: number): number {
  return Math.round((parte / total) * 1000) / 10;
}

function somar(valores: number[]): number {
  return valores.reduce((acc, value) => acc + value, 0);
}

function agregarContagem(
  tracks: TrackNorm[],
  campo: Contagem,
  time: string,
  avisos: string[]
): number | null {
  const faltando = tracks.filter((track) => track[campo] === null).map((track) => track.track_id);
  if (faltando.length === tracks.length) return null;
  if (faltando.length > 0) {
    avisos.push(
      `Campo ${campo} ausente nas tracks ${faltando.join(', ')} do time ${time}; o total desse time foi omitido.`
    );
    return null;
  }
  return somar(tracks.map((track) => track[campo] as number));
}

function montarAnotacao(entrega: EntregaNorm): ScoutAnotacaoVideo {
  const avisos: string[] = [];
  const porTime = new Map<string, TrackNorm[]>();
  for (const track of entrega.tracks) {
    const lista = porTime.get(track.time);
    if (lista) lista.push(track);
    else porTime.set(track.time, [track]);
  }

  const posseCompleta = entrega.tracks.every((track) => track.posse_s !== null);
  const posseTotal = posseCompleta ? somar(entrega.tracks.map((track) => track.posse_s as number)) : 0;
  if (!posseCompleta && entrega.tracks.length > 0) {
    const faltando = entrega.tracks.filter((track) => track.posse_s === null).map((track) => track.track_id);
    avisos.push(`Campo posse_s ausente nas tracks ${faltando.join(', ')}; posse % omitida.`);
  }

  const times: TimeAnotacao[] = [];
  for (const [time, tracks] of porTime) {
    const posseTime = tracks.every((track) => track.posse_s !== null)
      ? somar(tracks.map((track) => track.posse_s as number))
      : null;
    times.push({
      time,
      n_tracks: tracks.length,
      posse_s: posseTime,
      posse_pct: posseCompleta && posseTotal > 0 && posseTime !== null ? possePercentual(posseTime, posseTotal) : null,
      n_posses: agregarContagem(tracks, 'n_posses', time, avisos),
      passes: agregarContagem(tracks, 'passes', time, avisos),
      trocas: agregarContagem(tracks, 'trocas', time, avisos),
      desarmes: agregarContagem(tracks, 'desarmes', time, avisos),
      disputas: agregarContagem(tracks, 'disputas', time, avisos),
    });
  }

  let withBall: number | null = null;
  let withoutBall: number | null = null;
  if (entrega.equipe_nossa && posseCompleta) {
    if (!porTime.has(entrega.equipe_nossa)) {
      avisos.push(
        `equipe_nossa "${entrega.equipe_nossa}" não aparece em tracks[].time; lineup.possessionSecondsWith/Without omitidos.`
      );
    } else {
      const nossa = somar(
        entrega.tracks.filter((track) => track.time === entrega.equipe_nossa).map((track) => track.posse_s as number)
      );
      const deles = somar(
        entrega.tracks.filter((track) => track.time !== entrega.equipe_nossa).map((track) => track.posse_s as number)
      );
      withBall = Math.floor(nossa);
      withoutBall = Math.floor(deles);
    }
  } else if (entrega.equipe_nossa && !posseCompleta) {
    avisos.push('Posse incompleta; lineup.possessionSecondsWith/Without omitidos.');
  }

  const jogadores: JogadorAnotacao[] = entrega.tracks.map((track) => ({
    track_id: track.track_id,
    time: track.time,
    rotulo: track.rotulo,
    numero_camisa: track.numero_camisa,
    cor_camisa: track.cor_camisa,
    confianca: track.confianca,
    posse_s: track.posse_s,
    n_posses: track.n_posses,
    passes: track.passes,
    trocas: track.trocas,
    desarmes: track.desarmes,
    disputas: track.disputas,
  }));

  return {
    versao: ANOTACAO_VERSAO,
    origem: 'detector',
    fonte: {
      modelo: MODELO,
      rastreador: RASTREADOR,
      posse_regra: POSSE_REGRA,
      posse_min_frames: POSSE_MIN_FRAMES,
    },
    video_id: entrega.video_id,
    tempo_bola_s: entrega.tempo_bola_s,
    equipe_nossa: entrega.equipe_nossa,
    avisos,
    jogadores,
    times,
    app: {
      lineup: {
        possessionSecondsWith: withBall,
        possessionSecondsWithout: withoutBall,
      },
      estatisticas: null,
    },
  };
}

export function converterDetectorParaScout(input: unknown): ScoutAnotacaoVideo {
  return montarAnotacao(validarDetector(input));
}

export function anotacaoJson(anotacao: ScoutAnotacaoVideo): string {
  return `${JSON.stringify(anotacao, null, 2)}\n`;
}

function formatarNumero(value: number): string {
  return String(value).replace('.', ',');
}

function celula(value: string | number | null): string {
  if (value === null) return '';
  const text = typeof value === 'number' ? formatarNumero(value) : value;
  if (/[;"\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function linha(valores: Array<string | number | null>): string {
  return valores.map(celula).join(';');
}

export const CSV_JOGADORES_CABECALHO =
  'track_id;time;rotulo;numero_camisa;cor_camisa;confianca;posse_s;n_posses;passes;trocas;desarmes;disputas';

export const CSV_TIMES_CABECALHO =
  'time;n_tracks;posse_s;posse_pct;n_posses;passes;trocas;desarmes;disputas';

export function jogadoresCsv(anotacao: ScoutAnotacaoVideo): string {
  const linhas = anotacao.jogadores.map((row) =>
    linha([
      row.track_id,
      row.time,
      row.rotulo,
      row.numero_camisa,
      row.cor_camisa,
      row.confianca,
      row.posse_s,
      row.n_posses,
      row.passes,
      row.trocas,
      row.desarmes,
      row.disputas,
    ])
  );
  return `${[CSV_JOGADORES_CABECALHO, ...linhas].join('\n')}\n`;
}

export function timesCsv(anotacao: ScoutAnotacaoVideo): string {
  const linhas = anotacao.times.map((row) =>
    linha([
      row.time,
      row.n_tracks,
      row.posse_s,
      row.posse_pct,
      row.n_posses,
      row.passes,
      row.trocas,
      row.desarmes,
      row.disputas,
    ])
  );
  return `${[CSV_TIMES_CABECALHO, ...linhas].join('\n')}\n`;
}
