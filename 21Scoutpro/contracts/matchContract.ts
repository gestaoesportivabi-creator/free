/** Espelho dos DTOs do backend. A validação zod fica no servidor. */
export {
  MATCH_STATUSES,
  asEventLogList,
  type MatchStatus,
} from './matchLifecycle';

export interface MatchWriteDto {
  opponent?: string;
  adversario?: string;
  date?: string;
  data?: string;
  status?: string;
  collectionPhase?: 0 | 1 | 2;
  postMatchEventLog?: unknown[];
  playerStats?: Record<string, unknown>;
  teamStats?: Record<string, unknown>;
  lineup?: unknown;
}

export interface MatchDetailDto {
  id: string;
  opponent: string;
  date: string;
  status: string;
  postMatchEventLog: unknown[];
  startedAt?: string | null;
  endedAt?: string | null;
  finalizedAt?: string | null;
}
