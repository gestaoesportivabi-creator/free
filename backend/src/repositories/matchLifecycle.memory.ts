/**
 * Repositório em memória para o ciclo criar → coletar → encerrar → finalizar.
 * Não abre Prisma e não toca DATABASE_URL.
 */

import {
  asEventLogList,
  resolveMatchStatus,
  statusToPersist,
  timestampsForStatus,
  type MatchStatus,
} from '../contracts/matchLifecycle';

export interface MemoryMatch {
  id: string;
  equipeId: string;
  opponent: string;
  date: string;
  status: MatchStatus;
  startedAt: Date | null;
  endedAt: Date | null;
  finalizedAt: Date | null;
  postMatchEventLog: unknown[];
  lineup: { clockSnapshot?: { state?: string; isRunning?: boolean } } | null;
  collectionPhase: 0 | 1 | 2;
}

export function createMemoryMatchRepository(equipeId = 'eq-1') {
  const rows = new Map<string, MemoryMatch>();
  let seq = 0;

  const owned = (id: string, tenantEquipeId: string): MemoryMatch => {
    const row = rows.get(id);
    if (!row || row.equipeId !== tenantEquipeId) {
      throw new Error('Jogo não encontrado neste tenant');
    }
    return row;
  };

  return {
    create(input: { opponent: string; date: string; equipeId?: string }): MemoryMatch {
      seq += 1;
      const row: MemoryMatch = {
        id: `jogo-${seq}`,
        equipeId: input.equipeId ?? equipeId,
        opponent: input.opponent,
        date: input.date,
        status: 'AGENDADA',
        startedAt: null,
        endedAt: null,
        finalizedAt: null,
        postMatchEventLog: [],
        lineup: { clockSnapshot: { state: 'PRE_JOGO', isRunning: false } },
        collectionPhase: 0,
      };
      rows.set(row.id, row);
      return { ...row, postMatchEventLog: [...row.postMatchEventLog] };
    },

    collect(id: string, tenantEquipeId: string, event: unknown, clockState = 'PRIMEIRO_TEMPO'): MemoryMatch {
      const row = owned(id, tenantEquipeId);
      const nextStatus = statusToPersist(row.status, 'EM_ANDAMENTO', {
        clockState,
        eventCount: row.postMatchEventLog.length + 1,
      }) as MatchStatus;
      const stamps = timestampsForStatus(nextStatus, row);
      row.postMatchEventLog = [...asEventLogList(row.postMatchEventLog), event];
      row.status = resolveMatchStatus({
        status: nextStatus,
        postMatchEventLog: row.postMatchEventLog,
        lineup: { clockSnapshot: { state: clockState, isRunning: clockState !== 'INTERVALO' } },
        startedAt: stamps.startedAt,
      });
      row.startedAt = stamps.startedAt;
      row.endedAt = stamps.endedAt;
      row.finalizedAt = stamps.finalizedAt;
      row.lineup = { clockSnapshot: { state: clockState, isRunning: clockState === 'PRIMEIRO_TEMPO' || clockState === 'SEGUNDO_TEMPO' } };
      row.collectionPhase = clockState === 'SEGUNDO_TEMPO' || clockState === 'INTERVALO' ? 2 : 1;
      return { ...row, postMatchEventLog: [...row.postMatchEventLog] };
    },

    close(id: string, tenantEquipeId: string): MemoryMatch {
      const row = owned(id, tenantEquipeId);
      const nextStatus = statusToPersist(row.status, 'ENCERRADA', {
        clockState: 'ENCERRADO',
        eventCount: row.postMatchEventLog.length,
      }) as MatchStatus;
      const stamps = timestampsForStatus(nextStatus, row);
      row.status = nextStatus;
      row.startedAt = stamps.startedAt;
      row.endedAt = stamps.endedAt;
      row.finalizedAt = stamps.finalizedAt;
      row.lineup = { clockSnapshot: { state: 'ENCERRADO', isRunning: false } };
      row.collectionPhase = 2;
      return { ...row, postMatchEventLog: [...row.postMatchEventLog] };
    },

    finalize(id: string, tenantEquipeId: string): MemoryMatch {
      const row = owned(id, tenantEquipeId);
      const nextStatus = statusToPersist(row.status, 'FINALIZADA') as MatchStatus;
      const stamps = timestampsForStatus(nextStatus, row);
      row.status = nextStatus;
      row.startedAt = stamps.startedAt;
      row.endedAt = stamps.endedAt;
      row.finalizedAt = stamps.finalizedAt;
      return { ...row, postMatchEventLog: [...row.postMatchEventLog] };
    },

    getById(id: string, tenantEquipeId: string): MemoryMatch {
      const row = owned(id, tenantEquipeId);
      return { ...row, postMatchEventLog: asEventLogList(row.postMatchEventLog) };
    },

    list(tenantEquipeId: string): MemoryMatch[] {
      return [...rows.values()]
        .filter((row) => row.equipeId === tenantEquipeId)
        .map((row) => ({ ...row, postMatchEventLog: asEventLogList(row.postMatchEventLog) }));
    },
  };
}
