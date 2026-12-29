import { MatchRecord } from '../types/frontend';
import {
  isMatchStatus,
  lifecycleStatusToPersist,
  normalizeMatchStatus,
  resolveMatchStatus,
  type MatchStatus,
} from '../contracts/matchLifecycle';

export function isValidMatchStatus(v: unknown): v is NonNullable<MatchRecord['status']> {
  return normalizeMatchStatus(v as string) !== null || isMatchStatus(v);
}

/**
 * Status lido do banco, já no enum único.
 * Partida que nunca começou volta AGENDADA, mesmo com `em_andamento` gravado.
 */
export function inferStatusFromData(
  rawStatus: unknown,
  match: MatchRecord,
  jogo?: { collectionPhase?: number; postMatchEventLog?: unknown; postMatchEventCount?: number; lineup?: unknown; startedAt?: unknown; endedAt?: unknown; finalizedAt?: unknown }
): MatchStatus {
  return resolveMatchStatus({
    status: (rawStatus as string) ?? match.status,
    postMatchEventLog: Array.isArray(jogo?.postMatchEventLog)
      ? jogo?.postMatchEventLog
      : Array.isArray(match.postMatchEventLog)
        ? match.postMatchEventLog
        : undefined,
    postMatchEventCount: jogo?.postMatchEventCount ?? match.postMatchEventCount,
    collectionPhase: jogo?.collectionPhase ?? match.collectionPhase,
    lineup: (jogo?.lineup ?? match.lineup) as MatchRecord['lineup'],
    teamStats: match.teamStats,
    playerStats: match.playerStats,
    startedAt: (jogo?.startedAt as string) ?? match.startedAt,
    endedAt: (jogo?.endedAt as string) ?? match.endedAt,
    finalizedAt: (jogo?.finalizedAt as string) ?? match.finalizedAt,
  });
}

/**
 * Gravação de status no enum único. Aceita os valores antigos na entrada.
 * Finalizar (`FINALIZADA` / `encerrado`) não é rebaixado por autosave atrasado.
 */
export function statusToPersist(
  existingStatus: string | null | undefined,
  incomingStatus: unknown,
  hints?: { clockState?: unknown; eventCount?: number }
): MatchStatus | undefined {
  return lifecycleStatusToPersist(existingStatus, incomingStatus as string, hints);
}

/**
 * A coluna de produção ainda é varchar. Até o SQL em docs/db/ ser aplicado,
 * a gravação continua nos quatro valores antigos. INTERVALO e ENCERRADA
 * ficam `em_andamento` na coluna; o relógio distingue os dois na leitura.
 */
export function statusForStorage(status: MatchStatus): 'disponivel' | 'em_andamento' | 'encerrado' | 'nao_executado' {
  if (status === 'FINALIZADA') return 'encerrado';
  if (status === 'CANCELADA') return 'nao_executado';
  if (status === 'AGENDADA') return 'disponivel';
  return 'em_andamento';
}
