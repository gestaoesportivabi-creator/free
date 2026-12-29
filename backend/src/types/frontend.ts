/**
 * Tipos do Frontend (compatibilidade)
 * Duplicados do 21Scoutpro/types.ts para evitar problemas de importação
 */

export type Position = 'Goleiro' | 'Fixo' | 'Ala' | 'Pivô';

export interface Player {
  id: string;
  name: string;
  nickname: string;
  position: Position;
  jerseyNumber: number;
  dominantFoot: 'Destro' | 'Canhoto' | 'Ambidestro';
  age: number;
  height: number;
  weight?: number;
  birthDate?: string;
  lastClub: string;
  photoUrl?: string;
  isTransferred?: boolean;
  transferDate?: string;
  injuryHistory?: InjuryRecord[];
  maxLoads?: unknown[];
  /** Conta de acesso do atleta (staff) */
  createAccess?: boolean;
  accessEmail?: string;
  accessPassword?: string;
  accessActive?: boolean;
  revokeAccess?: boolean;
  hasAccess?: boolean;
}

export interface InjuryRecord {
  id: string;
  playerId?: string;
  date?: string;
  type: string;
  location: string;
  side: 'Direito' | 'Esquerdo' | 'Bilateral' | 'N/A';
  severity: string;
  origin: 'Treino' | 'Jogo' | 'Outros';
  startDate: string;
  endDate?: string;
  daysOut?: number;
}

export interface PhysicalAssessment {
  id: string;
  playerId: string;
  date: string;
  weight: number;
  height: number;
  bodyFat: number;
  muscleMass: number;
  vo2max: number;
  flexibility: number;
  speed: number;
  strength: number;
  agility: number;
}

export type MatchClockPersistedState =
  | 'PRE_JOGO'
  | 'PRIMEIRO_TEMPO'
  | 'PAUSADO'
  | 'SINCRONIZANDO'
  | 'INTERVALO'
  | 'SEGUNDO_TEMPO'
  | 'ENCERRADO';

export interface MatchClockSnapshot {
  currentTimeSeconds: number;
  period: '1T' | '2T';
  state: MatchClockPersistedState;
  isRunning: boolean;
  firstHalfLocked: boolean;
}

export interface MatchRecord {
  id?: string;
  opponent: string;
  date: string;
  result: 'V' | 'D' | 'E';
  goalsFor: number;
  goalsAgainst: number;
  competition?: string;
  /** Mandante ou Visitante (partidas da tabela de campeonato) */
  location?: string;
  playerStats: { [playerId: string]: MatchStats };
  teamStats: MatchStats;
  playerRelationships?: { [p1: string]: { [p2: string]: { passes: number; assists: number } } };
  /** Quantidade de lances. A listagem manda só o número; o array vem no getById. */
  postMatchEventCount?: number;
  postMatchEventLog?: Array<{
    id: string;
    time: string;
    period: string;
    playerId: string;
    action: string;
    tipo: string;
    subtipo: string;
    passToPlayerId?: string;
    playerName?: string;
    passToPlayerName?: string;
    zone?: 'AT_ESQ' | 'AT_DIR' | 'DF_ESQ' | 'DF_DIR';
    recordedByUserId?: string;
    recordedByName?: string;
    wrongPassGeneratedTransition?: boolean;
    result?: string;
    cardType?: 'yellow' | 'secondYellow' | 'red';
    cardTeam?: 'for' | 'against';
    goalMethod?: string;
    isOpponentGoal?: boolean;
    assistPlayerId?: string;
    assistPlayerName?: string;
    foulTeam?: 'for' | 'against';
    isForUs?: boolean;
    kickerId?: string;
    kickerName?: string;
  }>;
  lineup?: {
    players: string[];
    bench: string[];
    ballPossessionStart: string;
    /** Segundos com/sem posse. Vivem no JSON do lineup; o adapter copia para a partida. */
    possessionSecondsWith?: number;
    possessionSecondsWithout?: number;
    /** Elenco convocado (persistido no JSON `lineup`) */
    selectedPlayerIds?: string[];
    clockSnapshot?: MatchClockSnapshot;
    /** Ids de lances excluídos no modo union. Um PUT atrasado não os recoloca. */
    deletedEventIds?: string[];
    /** Análise técnica livre da comissão pós-jogo */
    technicalAnalysis?: {
      tactical: string;
      technical: string;
      physical: string;
      behavioral: string;
      mental: string;
    };
  };
  substitutionHistory?: Array<{ playerOutId: string; playerInId: string; time: number; period: string }>;
  /** Segundos de posse. Espelho do que está em `lineup` depois do adapter. */
  possessionSecondsWith?: number;
  possessionSecondsWithout?: number;
  status?:
    | 'AGENDADA'
    | 'EM_ANDAMENTO'
    | 'INTERVALO'
    | 'ENCERRADA'
    | 'FINALIZADA'
    | 'CANCELADA'
    | 'encerrado'
    | 'em_andamento'
    | 'nao_executado'
    | 'disponivel';
  startedAt?: string | null;
  endedAt?: string | null;
  finalizedAt?: string | null;
  createdAt?: string;
  /** Fase da coleta (coluna `collection_phase` em `jogos`): 0 não iniciada, 1º tempo, 2º tempo */
  collectionPhase?: 0 | 1 | 2;
}

export interface MatchStats {
  goals: number;
  assists: number;
  passesCorrect: number;
  passesWrong: number;
  shotsOnTarget: number;
  shotsOffTarget: number;
  tacklesWithBall: number;
  tacklesWithoutBall: number;
  tacklesCounterAttack: number;
  transitionErrors: number;
  yellowCards?: number;
  redCards?: number;
  /** PSE da partida. A coluna é inteira (`rpe_partida`). */
  rpeMatch?: number;
  goalMethodsScored?: Record<string, number>;
  goalMethodsConceded?: Record<string, number>;
  minutesPlayed?: number;
  goalsConceded?: number;
  /** Tempos dos gols marcados (para gráficos por período); derivado do eventLog se não persistido */
  goalTimes?: Array<{ time: string; method?: string }>;
  /** Tempos dos gols sofridos (para gráficos por período); derivado do eventLog se não persistido */
  goalsConcededTimes?: Array<{ time: string; method?: string }>;
}

export interface WeeklySchedule {
  id: string;
  title: string;
  weekStart: string;
  weekEnd: string;
  equipeId?: string;
  days: DaySchedule[];
  isActive?: boolean;
  createdAt?: number;
}

export interface DaySchedule {
  day: string;
  date?: string;  // YYYY-MM-DD - data do dia
  activities: {
    time: string;
    activity: string;
    location: string;
    notes?: string;
    carga?: number;
    cargaPercent?: number;
    exerciseName?: string;
  }[];
}

/** Formato flat: cada linha = um evento (para Schedule component e ScheduleAlerts) */
export interface ScheduleDay {
  date: string;
  weekday: string;
  time: string;
  activity: string;
  location: string;
  notes?: string;
  carga?: number;
  cargaPercent?: number;
  exerciseName?: string;
}

export interface StatTargets {
  goals: number;
  assists: number;
  passesCorrect: number;
  passesWrong: number;
  shotsOn: number;
  shotsOff: number;
  tacklesPossession: number;
  tacklesNoPossession: number;
  tacklesCounter: number;
  transitionError: number;
}

export interface PlayerTimeControl {
  id: string;
  matchId: string;
  playerId: string;
  timeEntries: {
    entryTime: string;
    exitTime?: string;
  }[];
  totalTime: number;
}


export interface Team {
  id: string;
  nome: string;
  categoria?: string;
  temporada?: string;
  tecnicoId: string;
  clubeId?: string;
  createdAt: string;
}
