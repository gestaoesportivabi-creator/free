import type { ShotOriginZone } from './utils/shotCourtZones';

// User Types
export type UserRole = 'Treinador' | 'Preparador Físico' | 'Supervisor' | 'Diretor' | 'Atleta';

/** Plano na base (Role.name); usado para UI de cadeados — não confundir com `role` do front (Treinador, etc.) */
export type SubscriptionPlanName = 'ESSENCIAL' | 'COMPETICAO' | 'PERFORMANCE' | 'ADMINISTRADOR';

export interface User {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  /** Plano real do backend (ESSENCIAL, COMPETICAO, PERFORMANCE, ADMINISTRADOR) */
  planName?: SubscriptionPlanName;
  isPlatformAdmin?: boolean;
  photoUrl?: string;
  linkedPlayerId?: string;
  jogadorId?: string;
  equipeId?: string;
  /** Nome do time (exibição) — persiste no backend para outro dispositivo */
  teamDisplayName?: string;
  /** URL ou base64 do escudo — persiste no backend para outro dispositivo */
  teamShieldUrl?: string;
  /** Só para PUT /auth/profile ao alterar senha; nunca vem do servidor no login */
  password?: string;
}

// Championship Table Types
export interface ChampionshipMatch {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  team: string; // Nome da equipe
  opponent: string; // Nome do adversário
  competition: string; // Nome da competição
  location?: string; // Mandante/Visitante
  scoreTarget?: string; // Meta de desarmes esperada (texto livre)
  /** Coleta já vinculada a este card da agenda. */
  jogoId?: string | null;
  /** Quando o card foi criado. Desempata dois jogos no mesmo horário. */
  createdAt?: string;
}

export interface Championship {
  id: string;
  name: string;
  phase?: string; // Fase: "1 Fase classificatória" | "1 PlayOffs"
  /** Pontuação por resultado */
  pointsPerWin?: number;
  pointsPerDraw?: number;
  pointsPerLoss?: number;
  suspensionRules: {
    yellowCardsForSuspension: number; // Quantidade de amarelos para suspensão
    redCardSuspension: number; // Jogos de suspensão por vermelho
    yellowAccumulationSuspension: number; // Jogos de suspensão por acumulação de amarelos
  };
  /** Zerar cartões ao avançar de fase */
  resetCardsOnPhaseAdvance?: boolean;
  /** IDs das equipes participantes */
  teamIds?: string[];
  createdAt?: string;
}

// Player Types
export type Position = 'Goleiro' | 'Fixo' | 'Ala' | 'Pivô';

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
  returnDate?: string; // Data de retorno prevista
  returnDateActual?: string; // Data de retorno real
  daysOut?: number;
}

// Max Load Types
export type LoadType = 'Kg' | 'Repetições';

export interface MaxLoad {
  id: string;
  exerciseId: string;
  exerciseName: string;
  category: string;
  loadType: LoadType;
  value: number;
  date?: string; // Data do registro YYYY-MM-DD
}

export interface Player {
  id: string;
  name: string;
  nickname: string;
  position: Position;
  jerseyNumber: number;
  dominantFoot: 'Destro' | 'Canhoto' | 'Ambidestro';
  age: number;
  height: number;
  weight?: number; // Peso (kg)
  lastClub?: string;
  photoUrl?: string;
  isTransferred?: boolean;
  transferDate?: string;
  injuryHistory?: InjuryRecord[];
  birthDate?: string; // YYYY-MM-DD
  maxLoads?: MaxLoad[];
  /** Conta de acesso do atleta (staff) */
  createAccess?: boolean;
  accessEmail?: string;
  accessPassword?: string;
  accessActive?: boolean;
  revokeAccess?: boolean;
  hasAccess?: boolean;
}

// Match Types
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
  /** Passes que geraram transição (planilha pós-jogo) */
  passesTransition?: number;
  /** Passes em progressão (planilha pós-jogo) */
  passesProgression?: number;
  /** Finalização em zona de chute (planilha pós-jogo) */
  shotsShootZone?: number;
  /** Faltas (planilha pós-jogo) */
  fouls?: number;
  /** Defesas – goleiro (planilha pós-jogo) */
  saves?: number;
  /** Cartões amarelos (contabilizados por campeonato) */
  yellowCards?: number;
  /** Cartões vermelhos (contabilizados por campeonato) */
  redCards?: number;
  /** PSE média da partida (0-10) – Evolução PSE (Jogos) */
  rpeMatch?: number;
  /** Minutos jogados (Input de Dados / TimeControl) */
  minutesPlayed?: number;
  /** Gols tomados (equipe; Input de Dados) */
  goalsConceded?: number;
  /** Métodos dos gols feitos por método (Input de Dados) */
  goalMethodsScored?: Record<string, number>;
  /** Métodos dos gols tomados por método (Input de Dados) */
  goalMethodsConceded?: Record<string, number>;
  /** Tempos reais dos gols feitos (Input de Dados) */
  goalTimes?: Array<{ time: string; method?: string }>;
  /** Tempos reais dos gols tomados (Input de Dados) */
  goalsConcededTimes?: Array<{ time: string; method?: string }>;
  /** Gols em jogo aberto (Input de Dados) */
  goalsScoredOpenPlay?: number;
  /** Gols tomados em jogo aberto (Input de Dados) */
  goalsConcededOpenPlay?: number;
  /** Gols em bola parada (Input de Dados) */
  goalsScoredSetPiece?: number;
  /** Gols tomados em bola parada (Input de Dados) */
  goalsConcededSetPiece?: number;
}

export type PostMatchAction =
  | 'goal'
  | 'assist'
  | 'passCorrect'
  | 'passWrong'
  | 'passTransicao'
  | 'passProgressao'
  | 'shotOn'
  | 'shotOff'
  | 'shotZonaChute'
  | 'shotPost'
  | 'falta'
  | 'tackleWithBall'
  | 'tackleWithoutBall'
  | 'tackleCounter'
  | 'save'
  | 'card'
  | 'block'
  | 'corner'
  | 'freeKick'
  | 'penalty'
  | 'lateral';

export interface PostMatchEvent {
  id: string;
  time: string; // "MM:SS"
  period: '1T' | '2T';
  playerId: string;
  action: PostMatchAction;
  /** Tipo para exibição e dashboard (ex.: Gol, Passe, Finalização) */
  tipo: string;
  /** Subtipo para exibição e dashboard (ex.: A favor, Certo, No gol) */
  subtipo: string;
  /** ID do jogador que recebeu o passe (apenas para ações passCorrect/passWrong) */
  passToPlayerId?: string;
  /** Nome do atleta que fez a ação */
  playerName?: string;
  /** Nome do atleta que recebeu o passe (para passes) */
  passToPlayerName?: string;
  /** Zona da quadra (AT ESQ, AT DIR, DF ESQ, DF DIR) — lateral e escanteio */
  zone?: 'AT_ESQ' | 'AT_DIR' | 'DF_ESQ' | 'DF_DIR';
  /**
   * Região da quadra no lance (área, 10 m, faixa, lateral, centro).
   * Não reutiliza `zone`. Ausente em lances antigos.
   */
  shotOriginZone?: ShotOriginZone;
  /** ID do usuário que registrou a ação (auditoria) */
  recordedByUserId?: string;
  /** Nome do usuário que registrou a ação (auditoria) */
  recordedByName?: string;
  /** Método do gol (ex.: Ataque, Contra-ataque) – usado na análise de quartetos */
  goalMethod?: string;
  /** true se for gol do adversário */
  isOpponentGoal?: boolean;
  /** ID do jogador que deu a assistência (apenas para gol nosso) */
  assistPlayerId?: string;
  /** Nome do jogador que deu a assistência */
  assistPlayerName?: string;
  /** Falta cometida por nossa equipe ('for') ou pelo adversário ('against') */
  foulTeam?: 'for' | 'against';
  /** Passe errado que gerou transição (para gráfico Erros Críticos) */
  wrongPassGeneratedTransition?: boolean;
  /** Resultado bruto do evento para reidratação fiel do MatchScoutingWindow */
  result?: string;
  /** Tipo do cartão quando action = 'card' */
  cardType?: 'yellow' | 'secondYellow' | 'red';
  /** Time do cartão quando action = 'card' */
  cardTeam?: 'for' | 'against';
  /** Identifica se a bola parada foi a favor da nossa equipe */
  isForUs?: boolean;
  /** ID do cobrador para tiro livre/pênalti */
  kickerId?: string;
  /** Nome do cobrador para tiro livre/pênalti */
  kickerName?: string;
  /**
   * Tiro livre direto com barreira (faltas 1–5 da equipe que defende)
   * ou sem barreira (a partir da 6ª falta acumulada dessa equipe no período).
   */
  freeKickWall?: 'withWall' | 'noWall';
  /** Histórico da correção, no próprio lance, até existir `jogos_lances_edicoes`. */
  corrections?: Array<{
    at: string;
    before: { type?: string; playerId?: string; playerName?: string; shotOriginZone?: string; time?: number; period?: string };
    after: { type?: string; playerId?: string; playerName?: string; shotOriginZone?: string; time?: number; period?: string };
  }>;
}

export interface TechnicalAnalysis {
  tactical: string;
  technical: string;
  physical: string;
  behavioral: string;
  mental: string;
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
  waVideoRef?: string;
  waHasTeamStats?: boolean;
  id: string;
  opponent: string;
  date: string;
  result: 'V' | 'D' | 'E';
  goalsFor: number;
  goalsAgainst: number;
  competition?: string;
  /** Mandante ou Visitante (partidas da tabela de campeonato) — usado no filtro do Scout Coletivo */
  location?: string;
  /** Meta de desarmes esperada (texto livre) */
  scoreTarget?: string;
  playerStats: { [playerId: string]: MatchStats };
  teamStats: MatchStats;
  playerRelationships?: {
    [playerId1: string]: {
      [playerId2: string]: {
        passes: number; // Quantidade de passes entre os dois
        assists: number; // Quantidade de assistências
      }
    }
  };
  lineup?: {
    players: string[]; // IDs dos 5 jogadores em quadra (primeiro é goleiro)
    bench: string[]; // IDs dos jogadores no banco
    ballPossessionStart: 'us' | 'opponent'; // Quem começou com a bola
    /** Segundos com posse, gravados no JSON do lineup (a listagem não perde o campo). */
    possessionSecondsWith?: number;
    /** Segundos sem posse (adversário). */
    possessionSecondsWithout?: number;
    /** Horário de início do card da agenda (HH:MM), para não misturar dois jogos no mesmo dia. */
    kickoffTime?: string;
    /** Todos os atletas convocados para a partida — persiste ao reabrir/editar (não só quem tem lance no log) */
    selectedPlayerIds?: string[];
    clockSnapshot?: MatchClockSnapshot;
    /** Ids excluídos no modo union. O servidor também os guarda para um PUT atrasado. */
    deletedEventIds?: string[];
    /** Análise técnica livre da comissão pós-jogo */
    technicalAnalysis?: TechnicalAnalysis;
  };
  /**
   * Quantidade de lances persistidos. A listagem (`GET /matches`) omite o array
   * e manda este número; o log completo vem em `GET /matches/:id`.
   */
  postMatchEventCount?: number;
  postMatchEventLog?: PostMatchEvent[];
  /**
   * 'union' marca o client que exclui lance via deletedEventIds.
   * Campo ausente: app anterior — o servidor substitui o log inteiro
   * e omitir um evento continua apagando.
   */
  eventLogWriteMode?: 'union';
  /**
   * Ids de lances excluídos nesta coleta. Só vale com eventLogWriteMode 'union'.
   * Omitir o evento do array, sem este campo, não apaga o que já está gravado.
   */
  deletedEventIds?: string[];
  /** Histórico de substituições da partida */
  substitutionHistory?: Array<{
    playerOutId: string;
    playerInId: string;
    time: number; // segundos
    period: '1T' | '2T';
  }>;
  /** Segundos com posse de bola (nossa equipe) – evolução campeonato */
  possessionSecondsWith?: number;
  /** Segundos sem posse de bola – evolução campeonato */
  possessionSecondsWithout?: number;
  /** Horário de início (HH:MM) vindo do card da agenda. */
  kickoffTime?: string;
  /** Link do vídeo (ex.: YouTube) para análise na cabine de vídeo */
  videoUrl?: string;
  /** Status da partida para exibição e filtros */
  status?: 'encerrado' | 'em_andamento' | 'nao_executado' | 'disponivel';
  /** Quando a coleta foi criada. Desempata o próximo jogo no mesmo horário. */
  createdAt?: string;
  /**
   * Fase da coleta ao vivo / pós-jogo (metade em que os novos lances são registrados).
   * 0 = partida ainda não iniciada (só ao vivo, antes da escalação); 1 = 1º tempo; 2 = 2º tempo.
   * Persistido na coluna `collection_phase` da tabela `jogos` (e devolvido pela API em cada GET).
   */
  collectionPhase?: 0 | 1 | 2;
}

// Physical Assessment Types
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
  /** Jackson & Pollock — dobras (mm), opcional em registros antigos */
  chest?: number;
  axilla?: number;
  subscapular?: number;
  triceps?: number;
  abdominal?: number;
  suprailiac?: number;
  thigh?: number;
  bodyFatPercent?: number;
  actionPlan?: string;
  /** Usados no cálculo e na faixa Ideal/Adequado/Elevado (registros novos) */
  sex?: 'M' | 'F';
  ageYears?: number;
}

// Schedule Types - Formato flat: cada linha = um evento (data, horário, atividade)
export interface ScheduleDay {
  date: string;       // YYYY-MM-DD
  weekday: string;    // Nome do dia da semana
  time: string;       // HH:MM
  activity: string;   // Treino, Jogo, Musculação, etc.
  location: string;
  notes?: string;
  // Campos para Musculação: carga e porcentagem
  carga?: number;     // Carga em kg ou repetições
  cargaPercent?: number; // Porcentagem da carga máxima do atleta
  exerciseName?: string; // Nome do exercício (para Musculação)
}

// Compatibilidade: DaySchedule agrupado (usado pelo backend em alguns casos)
export interface DaySchedule {
  day: string;
  date?: string;      // YYYY-MM-DD - incluído para não perder a data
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

export interface WeeklySchedule {
  id: string;
  title: string;
  weekStart: string;
  weekEnd: string;
  startDate?: string;  // Alias para weekStart
  endDate?: string;    // Alias para weekEnd
  equipeId?: string;
  days: ScheduleDay[] | DaySchedule[];  // Aceita formato flat ou agrupado
  isActive?: boolean;
  createdAt?: number;
}

// Stat Targets Types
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

// Time Control Types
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

// Team Types
export interface Team {
  id: string;
  nome: string;
  categoria?: string;
  temporada?: string;
  tecnicoId: string;
  clubeId?: string;
  logoUrl?: string; // URL/base64 do escudo da equipe
  createdAt: string;
}

// Sport Config Types
export interface SportConfig {
  name: string;
  positions: Position[];
  playerCount: number;
  fieldType: string;
  icon: string;
  labels: {
    goals: string;
    assists: string;
    tackles: string;
    shots: string;
    shotsOn: string;
    shotsOff: string;
    cards: string;
    period: string;
  };
}
