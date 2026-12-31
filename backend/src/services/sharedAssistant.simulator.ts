/**
 * Simulador fiel às rotas de compatibilidade do Codex.
 * Persistência em memória: não escreve no Postgres do preview/produção.
 * Sem Hermes, sem Codex/GPT pago.
 */

export type TurnSource = 'app' | 'wa';
export type TurnState = 'pending' | 'done' | 'unavailable' | 'cancelled';

export type Turn = {
  seq: number;
  source: TurnSource;
  question: string;
  answer: string | null;
  state: TurnState;
  game_id: string | null;
  created: string;
};

type StoredTurn = Turn & {
  owner_id: string;
  team_id: string;
  external_id: string;
};

export class SharedAssistantDenied extends Error {
  readonly status = 403;
  constructor(message = 'Denied') {
    super(message);
    this.name = 'SharedAssistantDenied';
  }
}

export class SharedAssistantInvalid extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'SharedAssistantInvalid';
  }
}

const MESSAGE_ID = /^[-a-zA-Z0-9_]{8,80}$/;
const PENDING_TTL_MS = 5 * 60 * 1000;
const UNAVAILABLE_TEXT =
  'Codex indisponível. Histórico, placar e treinos salvos continuam disponíveis.';

let seqCounter = 0;
const turns: StoredTurn[] = [];
const trainings = new Map<string, Array<Record<string, unknown>>>();

function storeKey(ownerId: string, teamId: string) {
  return `${ownerId}::${teamId}`;
}

export function resetSharedAssistantStore() {
  seqCounter = 0;
  turns.length = 0;
  trainings.clear();
}

export function isSharedAssistantEnabled(): boolean {
  return process.env.SHARED_ASSISTANT_UNAVAILABLE !== '1';
}

export function assertTeamAccess(teamId: string, equipeIds: string[] | undefined) {
  if (!teamId.trim()) throw new SharedAssistantInvalid('Selecione a equipe.');
  if (!equipeIds?.includes(teamId)) {
    throw new SharedAssistantDenied('Equipe fora do escopo.');
  }
}

export function validateMessageId(messageId: string) {
  if (!MESSAGE_ID.test(messageId)) {
    throw new SharedAssistantInvalid('messageId inválido.');
  }
}

export function extractQuestion(messages: unknown): string {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new SharedAssistantInvalid('messages é obrigatório');
  }
  const lastUser = [...messages]
    .reverse()
    .find(
      (m) =>
        m &&
        typeof m === 'object' &&
        (m as { role?: string }).role === 'user' &&
        typeof (m as { content?: unknown }).content === 'string'
    ) as { content: string } | undefined;
  if (!lastUser) throw new SharedAssistantInvalid('Nenhuma mensagem válida');
  return lastUser.content.trim();
}

export function validateQuestion(question: string) {
  if (question.length < 1 || question.length > 255) {
    throw new SharedAssistantInvalid('A pergunta precisa ter de 1 a 255 caracteres.');
  }
  if (
    question.includes('@') ||
    /https?:\/\//i.test(question) ||
    /senha|password|token|cpf/i.test(question) ||
    /\d{9,}/.test(question) ||
    /[<>]/.test(question)
  ) {
    throw new SharedAssistantInvalid('Pergunta recusada pelo contrato do assistente.');
  }
}

function expireStalePending(ownerId: string, teamId: string) {
  const cutoff = Date.now() - PENDING_TTL_MS;
  for (const turn of turns) {
    if (
      turn.owner_id === ownerId &&
      turn.team_id === teamId &&
      turn.state === 'pending' &&
      Date.parse(turn.created) < cutoff
    ) {
      turn.state = 'cancelled';
      turn.answer = turn.answer ?? 'Solicitação cancelada por tempo.';
    }
  }
}

function publicTurn(turn: StoredTurn): Turn {
  return {
    seq: turn.seq,
    source: turn.source,
    question: turn.question,
    answer: turn.answer,
    state: turn.state,
    game_id: turn.game_id,
    created: turn.created,
  };
}

function teamTurns(ownerId: string, teamId: string) {
  return turns
    .filter((t) => t.owner_id === ownerId && t.team_id === teamId)
    .sort((a, b) => a.seq - b.seq);
}

function simulateAnswer(question: string, ownerId: string, teamId: string): string {
  const q = question.trim();
  const upper = q.toUpperCase();
  if (upper === 'CANCELAR') {
    for (const turn of teamTurns(ownerId, teamId)) {
      if (turn.state === 'pending') {
        turn.state = 'cancelled';
        turn.answer = 'Assunto encerrado. Histórico e treinos salvos foram preservados.';
      }
    }
    return 'Assunto encerrado. Histórico e treinos salvos foram preservados.';
  }
  if (upper === 'ÚLTIMA RESPOSTA' || upper === 'ULTIMA RESPOSTA' || upper === 'VER RESPOSTA') {
    const lastDone = [...teamTurns(ownerId, teamId)].reverse().find((t) => t.state === 'done');
    return lastDone?.answer || 'Ainda não há resposta concluída nesta conversa.';
  }
  if (upper === 'RETOMAR TREINO') {
    const saved = trainings.get(storeKey(ownerId, teamId)) ?? [];
    if (saved.length === 0) return 'Não há treino salvo para esta equipe.';
    const last = saved[saved.length - 1];
    return `Treino recuperado: ${String(last.objetivo)} · ${String(last.duracao_min)} min · ${String(last.participantes)} pessoas. A agenda não foi alterada.`;
  }
  if (upper === 'SALVAR TREINO') {
    const list = trainings.get(storeKey(ownerId, teamId)) ?? [];
    list.push({
      objetivo: 'Reagir ao gol sofrido sob pressão alta',
      duracao_min: 20,
      participantes: 8,
      agendado: false,
    });
    trainings.set(storeKey(ownerId, teamId), list);
    return 'Treino salvo. A agenda não foi alterada.';
  }
  if (/itaj[aá]i|1:28:39/i.test(q)) {
    return 'O gol do Itajaí em 1:28:39 saiu após perda no corredor central.';
  }
  if (/20 minutos|press[aã]o alta/i.test(q)) {
    return 'Mantive 20 minutos e oito pessoas. A adaptação para pressão alta prioriza saída curta e apoio no corredor.';
  }
  if (/placar|[uú]ltimo jogo/i.test(q)) {
    return 'Consulta de placar disponível sem IA. No simulador, use a memória tática da equipe para os jogos salvos.';
  }
  return `Simulador Scout21: ${q}`;
}

export function listHistory(ownerId: string, teamId: string, after: number) {
  expireStalePending(ownerId, teamId);
  const all = teamTurns(ownerId, teamId).filter((t) => t.seq > after);
  const slice = all.slice(0, 51);
  const items = slice.slice(0, 50).map(publicTurn);
  const hasMore = slice.length > 50;
  const pending = items.find((t) => t.state === 'pending');
  const nextAfter = pending
    ? pending.seq - 1
    : items.length > 0
      ? items[items.length - 1].seq
      : after;
  return { items, after: nextAfter, hasMore };
}

export function askSimulator(params: {
  ownerId: string;
  teamId: string;
  messageId: string;
  question: string;
  source?: TurnSource;
}): { turn: Turn; replay: boolean } {
  const source = params.source ?? 'app';
  expireStalePending(params.ownerId, params.teamId);

  const existing = turns.find(
    (t) =>
      t.owner_id === params.ownerId &&
      t.source === source &&
      t.external_id === params.messageId
  );
  if (existing) {
    if (existing.team_id !== params.teamId || existing.question !== params.question) {
      throw new SharedAssistantDenied('Denied');
    }
    if (existing.state === 'pending') {
      throw new SharedAssistantInvalid('Solicitação em andamento.');
    }
    return { turn: publicTurn(existing), replay: true };
  }

  const pending = teamTurns(params.ownerId, params.teamId).find((t) => t.state === 'pending');
  if (pending) {
    throw new SharedAssistantInvalid('Uma resposta está em andamento.');
  }

  seqCounter += 1;
  const created = new Date().toISOString();
  const stored: StoredTurn = {
    seq: seqCounter,
    owner_id: params.ownerId,
    team_id: params.teamId,
    source,
    external_id: params.messageId,
    question: params.question,
    answer: null,
    state: 'pending',
    game_id: null,
    created,
  };
  turns.push(stored);

  if (!isSharedAssistantEnabled()) {
    stored.state = 'unavailable';
    stored.answer = UNAVAILABLE_TEXT;
    return { turn: publicTurn(stored), replay: false };
  }

  stored.answer = simulateAnswer(params.question, params.ownerId, params.teamId);
  stored.state = 'done';
  return { turn: publicTurn(stored), replay: false };
}

export function getTacticalMemoryProposal(ownerId: string, teamId: string) {
  return {
    jogos: [
      {
        id: '44444444-4444-4444-8444-444444444444',
        adversario: 'Itajaí',
        data: '2026-11-23',
        gols_pro: 0,
        gols_contra: 3,
        equipe_id: teamId,
      },
    ],
    treinos: trainings.get(storeKey(ownerId, teamId)) ?? [],
  };
}

export function writeSseAnswer(answer: string): string {
  return `data: ${JSON.stringify({ choices: [{ delta: { content: answer } }] })}\n\ndata: [DONE]\n\n`;
}
