import type { MatchRecord } from '../types';
import { matchesApi } from '../services/api';
import { isPersistedServerMatchId } from './matchIds';
import { preserveEncerradoStatus } from './matchStatus';

export type PostMatchEventLogVerifyStatus = 'confirmed' | 'shorter' | 'unavailable';

function readEventLog(value: unknown): MatchRecord['postMatchEventLog'] | null {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value) as unknown;
      return readEventLog(parsed);
    } catch {
      return null;
    }
  }
  if (value && typeof value === 'object') {
    const record = value as { postMatchEventLog?: unknown; events?: unknown; lances?: unknown };
    return readEventLog(record.postMatchEventLog ?? record.events ?? record.lances);
  }
  return null;
}

const warnedUnavailableIds = new Set<string>();

/** Avisa uma vez. Se o PUT já devolveu a fita completa, o GET falho não vira spam. */
export function warnIfEventLogUnverified(
  status: PostMatchEventLogVerifyStatus,
  saved: MatchRecord,
  expectedLogLength: number,
  reason?: PostMatchEventLogVerifyReason,
): void {
  if (status !== 'unavailable') return;
  const savedLog = readEventLog(saved.postMatchEventLog);
  const savedLength = savedLog ? savedLog.length : 0;
  if (savedLength >= expectedLogLength && expectedLogLength > 0) return;
  const id = saved.id != null ? String(saved.id) : '';
  const key = id || 'sem-id';
  if (warnedUnavailableIds.has(key)) return;
  warnedUnavailableIds.add(key);
  const cause =
    reason === 'get_falhou'
      ? 'a leitura da partida falhou'
      : reason === 'nao_persistido'
        ? 'a partida ainda não tem id do servidor'
        : 'a leitura da partida não devolveu a lista de lances';
  console.warn(
    `Não foi possível conferir a fita agora: ${cause}. A coleta já gravada foi mantida.`,
    saved.id,
  );
}

export type PostMatchEventLogVerifyReason = 'nao_persistido' | 'get_falhou' | 'fita_ausente';

export interface PostMatchEventLogVerifyResult {
  status: PostMatchEventLogVerifyStatus;
  /** Partida a manter na tela. GET ausente não substitui a coleta local. */
  match: MatchRecord;
  serverLogLength?: number;
  reason?: PostMatchEventLogVerifyReason;
}

/**
 * Confere a fita depois do PUT. 404, rede ou corpo sem log devolvem `unavailable`
 * e preservam `saved` — o GET de verificação não apaga a coleta.
 */
export async function verifyPostMatchEventLog(
  saved: MatchRecord,
  expectedLogLength: number,
  fetchById: (id: string) => Promise<MatchRecord | null> = (id) => matchesApi.getById(id)
): Promise<PostMatchEventLogVerifyResult> {
  const id = saved.id != null ? String(saved.id).trim() : '';
  if (!isPersistedServerMatchId(id)) {
    return { status: 'unavailable', match: saved, reason: 'nao_persistido' };
  }

  let fresh: MatchRecord | null = null;
  try {
    fresh = await fetchById(id);
  } catch {
    fresh = null;
  }

  const serverLog = fresh ? readEventLog(fresh.postMatchEventLog ?? fresh) : null;
  if (!fresh) {
    return { status: 'unavailable', match: saved, reason: 'get_falhou' };
  }
  if (!serverLog) {
    return { status: 'unavailable', match: saved, reason: 'fita_ausente' };
  }

  if (expectedLogLength > 0 && serverLog.length < expectedLogLength) {
    return {
      status: 'shorter',
      match: saved,
      serverLogLength: serverLog.length,
    };
  }

  return {
    status: 'confirmed',
    match: preserveEncerradoStatus(saved, {
      ...saved,
      ...fresh,
      id: fresh.id || saved.id,
      postMatchEventLog: serverLog.length >= expectedLogLength ? serverLog : saved.postMatchEventLog,
    }),
    serverLogLength: serverLog.length,
  };
}

/** PUT estourou ou a rede caiu: o servidor pode ter gravado mesmo assim. */
export function isUnconfirmedSaveError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    msg.includes('tempo esgotado') ||
    msg.includes('timeout') ||
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('erro ao comunicar') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504')
  );
}

export const SAVE_UNCONFIRMED_MESSAGE =
  'Não foi possível confirmar o salvamento no servidor. A coleta continua nesta tela e não foi apagada. Tente novamente.';
