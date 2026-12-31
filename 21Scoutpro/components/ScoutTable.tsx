import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Table, Printer, Trash2, Save, ChevronDown, ChevronUp, X, Minus, Clock, Goal, Shield, Zap, AlertTriangle, ArrowRightLeft, Target, Users, Activity, Gauge, Square, ArrowUpDown, Calendar, ArrowLeft, Play, Pause, RotateCcw, Ambulance, Ban, Lock, Edit2, ArrowUp, ArrowDownRight, ArrowDown, BookOpen } from 'lucide-react';
import { MatchRecord, MatchStats, Player, PlayerTimeControl, Team, Championship, PostMatchEvent, TechnicalAnalysis } from '../types';
import { computePlayerPhysiologyForMatch, loadPhysiologySources, type PhysiologySources } from '../utils/playerPhysiologyForMatch';
import { calcularIndiceFisico } from '../utils/calcularIndiceFisico';
import { getChampionshipCards, getPlayerStatus } from '../utils/championshipCards';
import { parseLocalDateOnly, formatDateSafe, getTodayLocalYmd, toLocalYmd } from '../utils/dateUtils';
import { championshipMatchesApi, matchesApi, timeControlsApi } from '../services/api';
import { loadMatchWithEventLog } from '../utils/matchEventLog';
import { matchNeedsEventLogFetch, mergeMatchWithEventLog, ourGoalsStillPending } from '../utils/matchListState';
import { postMatchEventKeys } from '../utils/postMatchEventList';
import { TimeSelectionModal } from './TimeSelectionModal';
import { MatchTypeModal, MatchType } from './MatchTypeModal';
import { MatchScoutingWindow } from './MatchScoutingWindow';
import { CollectionTypeSelector, CollectionType } from './CollectionTypeSelector';
import { isPersistedServerMatchId } from '../utils/matchUpsert';
import { findAgendaForFixture, findCollectedMatchForFixture, readKickoffTime, sameFixtureBase } from '../utils/reopenRealtimeCollection';
import { draftIdForChampionshipMatch } from '../utils/matchIds';
import { buildPrepSelectionSave, prepSelectionSignature, prepSquadIdsFromLineup, shouldPersistPrepSelection, type LineupDraftRecord } from '../utils/startingLineupDraft';
import { consumeOpenPrep, markExplicitScoutStart, peekOpenPrep, prepReopenTarget } from '../utils/prepReopen';
import { canStartScoutAgain, consumeReturnToGameList, markReturnToGameList, peekReturnToGameList } from '../utils/finalizedMatchNav';
import { isMatchFinalizedForScout } from '../utils/matchStatus';
import { calendarBadgeForSavedMatch, calendarBadgeForScheduled, dropUncollectedFixtureShells, findSavedMatchForAgenda } from '../utils/calendarListStatus';
import { selectDashboardNextMatch } from '../utils/dashboardNextMatch';
import { peekOpenMatchAnalysisId, consumeOpenMatchAnalysisId } from '../utils/openMatchAnalysis';
import { consumeFinalizedMatch, matchForPendingAnalysis, peekFinalizedMatch } from '../utils/finalizedMatchHandoff';
import {
  isEmailNotVerifiedSaveError,
  isTrialExpiredSaveError,
  notifyEmailNotVerifiedMatchSave,
} from '../utils/trialExpiredSave';
import { TrialExpiredNotice } from './TrialExpiredNotice';
import { EMPTY_UNION_EVENT_LOG_MESSAGE, isEmptyUnionEventLogError } from '../utils/eventLogConflict';
import { athleteRosterLabel } from '../utils/athleteRosterLabel';
import { ShotHeatMap } from './liveScout/ShotHeatMap';
import { selectAllAvailablePrepAthletes } from '../utils/prepSelectAll';
import { isOurFinalization, readShotOriginZone, SHOT_ORIGIN_ZONES, type ShotOriginZone } from '../utils/shotCourtZones';
import { resolveLiveTeamName } from '../utils/liveTeamName';
import { matchResultLabel, matchResultTone } from '../utils/matchResultLabel';
import { countWoodworkShots } from '../utils/shotsOnTarget';
import { listPostMatchEvents } from '../utils/postMatchEventList';
import { PrepStartingLineup, courtLineupReady } from './PrepStartingLineup';

const OPPONENT_TEAM_ID = 'OPPONENT_TEAM';
const EMPTY_TECHNICAL_ANALYSIS: TechnicalAnalysis = {
    tactical: '',
    technical: '',
    physical: '',
    behavioral: '',
    mental: '',
};

/** IDs de atletas nossos (não adversário) a partir do log — fallback quando não há `lineup.selectedPlayerIds` legado */
function collectPlayerIdsFromPostMatchLog(log: PostMatchEvent[] | undefined): string[] {
    if (!log?.length) return [];
    const ids = new Set<string>();
    for (const e of log) {
        const pid = e.playerId != null ? String(e.playerId).trim() : '';
        if (pid && pid !== OPPONENT_TEAM_ID) ids.add(pid);
        if (e.passToPlayerId) ids.add(String(e.passToPlayerId).trim());
        if (e.assistPlayerId) ids.add(String(e.assistPlayerId).trim());
    }
    return [...ids];
}

interface GoalTime {
    id: string;
    time: string;
    method: string; // Método do gol
}

interface GoalConceded {
    id: string;
    time: string;
    method: string; // Método do gol tomado
}

interface ScoutEntry {
    id: string;
    date: string;
    athleteId: string;
    athleteName: string;
    jerseyNumber: number | string;
    position: string;
    status: 'Ativo' | 'Suspenso' | 'Lesionado';
    goals: number;
    goalTimes: GoalTime[]; // Array para múltiplos gols
    assists: number;
    passesCorrect: number;
    passesWrong: number;
    shotsOn: number;
    shotsOff: number;
    tacklesPossession: number;
    tacklesNoPossession: number;
    tacklesCounter: number;
    transitionError: number;
    card: 'Nenhum' | 'Amarelo' | 'Vermelho' | 'Amarelo/Vermelho' | 'Amarelo/Amarelo/Vermelho';
    rpe: number;
}

// Lista de métodos de gol
const GOAL_METHODS = [
    'Contra Ataque',
    'Escanteio',
    'Penalti',
    'Falta',
    'Lateral',
    'Roubada de Bola 1 linha',
    'Bola Rolando'
];


// Campos de lesão removidos do Input de Dados - agora apenas na Gestão de Equipe

interface ChampionshipMatch {
    id: string;
    date: string;
    time: string;
    opponent: string;
    competition: string;
    location?: string;
    scoreTarget?: string;
    jogoId?: string | null;
}

type CalendarMatchItem = (MatchRecord & { type: 'saved' }) | (ChampionshipMatch & { type: 'scheduled' });

interface ScoutTableProps {
    onSave?: (
        match: MatchRecord | LineupDraftRecord,
        options?: { source?: 'manual' | 'autosave'; lineupDraft?: boolean }
    ) => void | MatchRecord | undefined | Promise<MatchRecord | undefined | void>;
    players: Player[];
    competitions: string[];
    matches?: MatchRecord[];
    initialData?: { date: string; opponent: string; competition: string; location?: string; scoreTarget?: string; time?: string };
    onInitialDataUsed?: () => void;
    championshipMatches?: ChampionshipMatch[];
    schedules?: { days?: unknown[]; isActive?: unknown }[];
    teams?: Team[];
    championships?: Championship[];
    /** Chamado quando o popup Depois da Partida abre/fecha (para recolher sidebar e dar espaço) */
    onPostMatchOpenChange?: (open: boolean) => void;
    /** Chamado ao excluir uma partida salva do calendário */
    onDeleteMatch?: (matchId: string) => void | Promise<void>;
    /** Chamado ao excluir uma partida programada (planilha de campeonato) — necessário para mostrar lixeira nos cartões `scheduled` */
    onDeleteChampionshipMatch?: (championshipMatchId: string) => void | Promise<void>;
    /** Plano Essencial: cadeados em colunas e coleta tempo real */
    isFreePlan?: boolean;
    /** Repassados pelo App (ex.: sidebar); reservado para evoluções */
    currentUser?: import('../types').User | null;
    onScoutWindowOpenChange?: (open: boolean) => void;
    /** Id da análise na URL. Recarregar /dashboard/partida/:id reabre essa partida. */
    routeAnalysisMatchId?: string | null;
    onAnalysisRouteChange?: (matchId: string | null) => void;
}

const emptyPhysiology = { psrMatchDay: null, pseAfterLastTraining: null, sleepMatchDay: null, dorMuscularMatchDay: null };

function renderIndiceFisicoInfo(indiceFisico: ReturnType<typeof calcularIndiceFisico> | null): React.ReactNode {
    if (!indiceFisico) {
        return <span className="text-zinc-400">Sem índice físico</span>;
    }
    if ('error' in indiceFisico) {
        return <span className="text-red-400 text-[8px] font-bold">IF inválido</span>;
    }

    let colorClass = 'text-red-400';
    let Icon: React.ComponentType<{ size?: number; className?: string }> = ArrowDown;
    let iconClass = 'text-red-400';

    if (indiceFisico.indice >= 85) {
        colorClass = 'text-emerald-400';
        Icon = ArrowUp;
        iconClass = 'text-emerald-400';
    } else if (indiceFisico.indice >= 70) {
        colorClass = 'text-sky-400';
        Icon = Minus;
        iconClass = 'text-sky-400';
    } else if (indiceFisico.indice >= 50) {
        colorClass = 'text-amber-400';
        Icon = ArrowDownRight;
        iconClass = 'text-amber-400';
    }

    return (
        <span className="inline-flex items-center justify-end gap-1.5 text-zinc-300">
            <span className="text-zinc-400 text-[10px]">IF</span>
            <span className={`font-black text-[14px] leading-none ${colorClass}`}>{indiceFisico.indice}%</span>
            <Icon size={12} className={iconClass} />
            <span className={`text-[10px] font-black ${colorClass}`}>{indiceFisico.status}</span>
        </span>
    );
}

export const ScoutTable: React.FC<ScoutTableProps> = ({
  onSave,
  players,
  competitions,
  matches = [],
  initialData,
  onInitialDataUsed,
  championshipMatches = [],
  schedules = [],
  teams = [],
  championships = [],
  onPostMatchOpenChange,
  onDeleteMatch,
  onDeleteChampionshipMatch,
  isFreePlan = false,
  routeAnalysisMatchId = null,
  onAnalysisRouteChange,
}) => {
    // Estado para controlar quais partidas estão expandidas
    const [expandedMatches, setExpandedMatches] = useState<Set<string>>(new Set());
    const [isCreatingNew, setIsCreatingNew] = useState(false); // Inicialmente calendário; form ao clicar em partida ou Nova Partida
    const [savedMatchId, setSavedMatchId] = useState<string | null>(null); // ID da partida salva
    const [isViewMode, setIsViewMode] = useState(false); // Modo visualização (após salvar)
    const [showMatchTypeModal, setShowMatchTypeModal] = useState(false); // Modal de tipo de partida
    const [showScoutingWindow, setShowScoutingWindow] = useState(false); // Janela de coleta
    const [selectedMatchType, setSelectedMatchType] = useState<MatchType>('normal');
    const [selectedExtraTimeMinutes, setSelectedExtraTimeMinutes] = useState<number>(5);
    const [selectedScheduledMatch, setSelectedScheduledMatch] = useState<ChampionshipMatch | null>(null); // Partida programada selecionada
    const [selectedPlayersForMatch, setSelectedPlayersForMatch] = useState<Set<string>>(new Set()); // IDs dos jogadores selecionados
    const prepSessionRef = useRef(0);
    const prepChainRef = useRef<Promise<void>>(Promise.resolve());
    const prepSavedIdBySessionRef = useRef(new Map<number, string>());
    const prepSignatureBySessionRef = useRef(new Map<number, string>());
    const prepEverBySessionRef = useRef(new Map<number, boolean>());
    const [preparationMatchType, setPreparationMatchType] = useState<MatchType>('normal'); // Tipo de partida para preparação
    const [physiologySources, setPhysiologySources] = useState<PhysiologySources | null>(null);

    useEffect(() => {
        let mounted = true;
        const load = async () => {
            try {
                const sources = await loadPhysiologySources(schedules);
                if (mounted) setPhysiologySources(sources);
            } catch (err) {
                console.error('Erro ao carregar fisiologia para preparação:', err);
            }
        };
        load();
        const onRefresh = () => { load(); };
        window.addEventListener('wellness-updated', onRefresh);
        return () => {
            mounted = false;
            window.removeEventListener('wellness-updated', onRefresh);
        };
    }, [schedules]);

    // Após Finalizar coleta em /scout-realtime → abre Análise da Partida
    useEffect(() => {
        const pendingId = peekOpenMatchAnalysisId() || routeAnalysisMatchId;
        if (!pendingId) return;
        const openAnalysis = (found: MatchRecord) => {
            setSelectedMatch(found);
            setSelectedScheduledMatch(null);
            setViewMode('analysis');
            setShowPostMatchSheet(false);
            setIsCreatingNew(false);
            setShowRealtimePrepForSavedMatch(false);
        };
        const found = matchForPendingAnalysis(pendingId, matches, peekFinalizedMatch());
        if (found) {
            // A rota da partida já aberta não pode fechar a preparação quando a lista atualiza.
            if (!peekOpenMatchAnalysisId() && selectedMatchIdRef.current === String(pendingId)) {
                return;
            }
            openAnalysis(found);
            // Consome depois da pintura. No Strict Mode a montagem descartada cancela o timer e o id continua disponível.
            const timer = window.setTimeout(() => {
                if (peekOpenMatchAnalysisId() === String(pendingId)) {
                    consumeOpenMatchAnalysisId();
                    consumeFinalizedMatch();
                }
            }, 0);
            return () => window.clearTimeout(timer);
        }
        let cancelled = false;
        void matchesApi.getById(pendingId).then((full) => {
            if (cancelled || !full?.id) return;
            if (!peekOpenMatchAnalysisId() && selectedMatchIdRef.current === String(pendingId)) return;
            openAnalysis(full);
            if (peekOpenMatchAnalysisId() === String(pendingId)) {
                consumeOpenMatchAnalysisId();
                consumeFinalizedMatch();
            }
        }).catch(() => {
            /* a lista seguinte tenta de novo enquanto o id continuar guardado */
        });
        return () => {
            cancelled = true;
        };
    }, [matches, routeAnalysisMatchId]);
    const [preparationExtraTimeMinutes, setPreparationExtraTimeMinutes] = useState<number>(5); // Minutos de acréscimo
    const [showStartScoutConfirmation, setShowStartScoutConfirmation] = useState<boolean>(false); // Modal de confirmação
    const [collectionType, setCollectionType] = useState<'realtime' | 'postmatch' | null>(null); // Tipo de coleta (null = seletor)
    const [showPostMatchSheet, setShowPostMatchSheet] = useState<boolean>(false); // Planilha pós-jogo
    const [showRealtimePrepForSavedMatch, setShowRealtimePrepForSavedMatch] = useState<boolean>(false); // Preparação tempo real para partida salva (seleção de atletas antes de abrir aba)
    const [prepCourtIds, setPrepCourtIds] = useState<string[]>([]);
    const [prepBallStart, setPrepBallStart] = useState<'us' | 'opponent' | null>('us');
    const prepCourtRef = useRef<string[]>([]);
    const prepBallRef = useRef<'us' | 'opponent' | null>(null);
    prepCourtRef.current = prepCourtIds;
    prepBallRef.current = prepBallStart;

    // Notificar App quando popup Depois da Partida abre/fecha (para recolher sidebar) - só quando muda, não sobrescreve toggle manual
    const prevPostMatchOpen = useRef<boolean | undefined>(undefined);
    useEffect(() => {
        if (prevPostMatchOpen.current !== showPostMatchSheet) {
            prevPostMatchOpen.current = showPostMatchSheet;
            onPostMatchOpenChange?.(showPostMatchSheet);
        }
    }, [showPostMatchSheet, onPostMatchOpenChange]);
    const [preparationAthleteFilter, setPreparationAthleteFilter] = useState<'todos' | 'goleiros' | 'linha'>('todos');
    const [preparationFutsalHint, setPreparationFutsalHint] = useState<string | null>(null);

    const selectPrepAthleteFilter = useCallback((t: 'todos' | 'goleiros' | 'linha') => {
        setPreparationFutsalHint(null);
        setPreparationAthleteFilter(t);
    }, []);
    const prepAthletesVisible = (list: Player[]) => {
        if (preparationAthleteFilter === 'goleiros') return list.filter((p) => p.position === 'Goleiro');
        if (preparationAthleteFilter === 'linha') return list.filter((p) => p.position !== 'Goleiro');
        return list;
    };

    /** Futsal: mínimo 1 goleiro e 4 jogadores de linha. Ajusta aba e mensagem se faltar algo. */
    const validateFutsalLineupSelection = useCallback((): boolean => {
        const list = players || [];
        const gkIds = new Set(list.filter((p) => p.position === 'Goleiro').map((p) => String(p.id).trim()));
        const lineIds = new Set(list.filter((p) => p.position !== 'Goleiro').map((p) => String(p.id).trim()));
        let gkCount = 0;
        let lineCount = 0;
        selectedPlayersForMatch.forEach((id) => {
            if (gkIds.has(id)) gkCount += 1;
            else if (lineIds.has(id)) lineCount += 1;
        });
        if (gkCount < 1) {
            setPreparationAthleteFilter('goleiros');
            setPreparationFutsalHint('No futsal são 5 jogadores em quadra: selecione pelo menos 1 goleiro.');
            return false;
        }
        if (lineCount < 4) {
            setPreparationAthleteFilter('linha');
            setPreparationFutsalHint('Complete a equipe: selecione pelo menos 4 atletas de linha (1 goleiro + 4 de linha).');
            return false;
        }
        const related = list.filter((player) => selectedPlayersForMatch.has(String(player.id).trim()));
        if (!courtLineupReady(prepCourtIds, related)) {
            setPreparationFutsalHint('Na mesma tela, escolha o goleiro e os 4 que começam em quadra.');
            return false;
        }
        if (!prepBallStart) {
            setPreparationFutsalHint('Diga quem começa com a bola.');
            return false;
        }
        setPreparationFutsalHint(null);
        return true;
    }, [players, selectedPlayersForMatch, prepCourtIds, prepBallStart]);

    // Calendário: default últimos 3 meses + mês seguinte (cobre temporada em andamento)
    const [startDate, setStartDate] = useState<string>(() => {
        const now = new Date();
        return toLocalYmd(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    });
    const [endDate, setEndDate] = useState<string>(() => {
        const now = new Date();
        return toLocalYmd(new Date(now.getFullYear(), now.getMonth() + 2, 0));
    });
    const [viewMode, setViewMode] = useState<'calendar' | 'form' | 'analysis'>('calendar');
    const [trialExpiredNotice, setTrialExpiredNotice] = useState(false);
    const [selectedMatch, setSelectedMatch] = useState<MatchRecord | null>(null);
    const selectedMatchIdRef = useRef<string | null>(null);
    selectedMatchIdRef.current = selectedMatch?.id != null ? String(selectedMatch.id) : null;
    const [concededZoneOfferOpen, setConcededZoneOfferOpen] = useState(true);
    const [concededZonePickerOpen, setConcededZonePickerOpen] = useState(false);
    useEffect(() => {
        setConcededZoneOfferOpen(true);
        setConcededZonePickerOpen(false);
    }, [selectedMatch?.id]);
    const [eventLogLoading, setEventLogLoading] = useState(false);
    const [eventLogLoadError, setEventLogLoadError] = useState<string | null>(null);
    const [eventLogRetry, setEventLogRetry] = useState(0);
    const [technicalAnalysis, setTechnicalAnalysis] = useState<TechnicalAnalysis>(EMPTY_TECHNICAL_ANALYSIS);
    const [isSavingTechnicalAnalysis, setIsSavingTechnicalAnalysis] = useState(false);
    
    // Header state for the Match Record - tudo neutro por padrão
    const [opponent, setOpponent] = useState('');
    const [competition, setCompetition] = useState(''); // Vazio por padrão
    const [location, setLocation] = useState(''); // Vazio por padrão (Mandante/Visitante/vazio)
    const [scoreTarget, setScoreTarget] = useState(''); // Meta de desarmes esperada
    const [matchResult, setMatchResult] = useState<'Vitória' | 'Derrota' | 'Empate' | 'Sem informação'>('Sem informação');
    const [goalsConceded, setGoalsConceded] = useState<GoalConceded[]>([]); // Array de gols tomados com tempo e método
    const [goalsConcededSaved, setGoalsConcededSaved] = useState(false); // Flag para indicar se gols tomados foram salvos
    const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null); // Jogador selecionado para registrar estatísticas
    
    // Estados do cronômetro
    const [timerRunning, setTimerRunning] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0); // em segundos
    
    // Estados para jogadores em quadra (seleção manual)
    const [playersInField, setPlayersInField] = useState<Set<string>>(new Set());
    
    // Estados para Entradas e Saídas (TimeControl integrado)
    const [timeControls, setTimeControls] = useState<PlayerTimeControl[]>([]);
    const [isLoadingTimeControls, setIsLoadingTimeControls] = useState(false);
    const [showTimeModal, setShowTimeModal] = useState(false);
    const [timeModalType, setTimeModalType] = useState<'entry' | 'exit'>('entry');
    const [currentMatchId, setCurrentMatchId] = useState<string | null>(null);

    const [entries, setEntries] = useState<ScoutEntry[]>([
        {
            id: '1',
            date: getTodayLocalYmd(),
            athleteId: '',
            athleteName: '',
            jerseyNumber: '',
            position: '',
            status: 'Ativo',
            goals: 0,
            goalTimes: [],
            assists: 0,
            passesCorrect: 0,
            passesWrong: 0,
            shotsOn: 0,
            shotsOff: 0,
            tacklesPossession: 0,
            tacklesNoPossession: 0,
            tacklesCounter: 0,
            transitionError: 0,
            card: 'Nenhum',
            rpe: 5,
        }
    ]);

    // Auto-preenchimento: Trazer todos os atletas ativos quando não houver entries válidas (quando vem da gestão de equipe ou ao abrir a aba)
    useEffect(() => {
        // Só executar se não houver initialData (para não sobrescrever dados da tabela de campeonato)
        if (initialData) return;
        
        // Verificar se há entries válidas (com atleta selecionado)
        const hasValidEntries = entries.some(e => e.athleteId && e.athleteId.trim() !== '');
        
        // Se já tem entries válidas, não fazer nada
        if (hasValidEntries) return;
        
        // Se não tem players, não fazer nada
        if (!players || players.length === 0) return;
        
        // Obter jogadores ativos (não suspensos, não lesionados)
        const activePlayers = players.filter(p => {
            // Verificar se tem status e se está ativo
            if ((p as any).status) {
                return (p as any).status === 'Ativo';
            }
            // Se não tem status definido, considerar ativo
            return true;
        });
        
        // Se não há jogadores ativos, não fazer nada
        if (activePlayers.length === 0) return;
        
        // Criar entries para todos os jogadores ativos
        const currentDate = entries[0]?.date || getTodayLocalYmd();
        const newEntries = activePlayers.map((player, index) => ({
            id: `${Date.now()}-${index}`,
            date: currentDate,
            athleteId: String(player.id).trim(),
            athleteName: player.name,
            jerseyNumber: player.jerseyNumber,
            position: player.position,
            status: 'Ativo' as const,
            goals: 0,
            goalTimes: [],
            assists: 0,
            passesCorrect: 0,
            passesWrong: 0,
            shotsOn: 0,
            shotsOff: 0,
            tacklesPossession: 0,
            tacklesNoPossession: 0,
            tacklesCounter: 0,
            transitionError: 0,
            card: 'Nenhum' as const,
            rpe: 5,
        }));
        
        // Só atualizar se realmente criou entries novas (mais que a entrada vazia inicial)
        if (newEntries.length > 0) {
            setEntries(newEntries);
        }
    }, [players, initialData]); // Dependências: players e initialData (não incluir entries para evitar loop)

    // Cronômetro - atualizar tempo quando estiver rodando
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (timerRunning) {
            interval = setInterval(() => {
                setElapsedTime(prev => prev + 1);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [timerRunning]);

    // Função para formatar tempo do cronômetro (MM:SS)
    const formatTimerTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    // Função para formatar tempo do cronômetro para registro de eventos (MM:SS)
    const formatEventTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    // Calcular resultado automaticamente baseado em gols feitos vs tomados
    useEffect(() => {
        const totalGoalsScored = entries.reduce((sum, entry) => sum + entry.goals, 0);
        const totalGoalsConceded = goalsConceded.length;
        
        if (totalGoalsScored > totalGoalsConceded) {
            setMatchResult('Vitória');
        } else if (totalGoalsConceded > totalGoalsScored) {
            setMatchResult('Derrota');
        } else {
            setMatchResult('Empate');
        }
    }, [entries.map(e => e.goals).join(','), goalsConceded.length]);

    // Função para obter o próximo jogo programado
    const getNextScheduledMatch = (): ChampionshipMatch | null => {
        return selectDashboardNextMatch(championshipMatches, matches || [], new Date());
    };
    
    // Carregamento automático do próximo jogo programado
    useEffect(() => {
        // Só executar se não houver initialData (para não sobrescrever dados manualmente selecionados)
        if (initialData) return;
        
        // Só executar se não houver dados já preenchidos
        if (opponent.trim() !== '' || competition.trim() !== '') return;
        
        // Só executar se não estiver em modo visualização
        if (isViewMode) return;
        
        // Só executar uma vez ao montar o componente (quando entries está vazio ou tem apenas entrada vazia)
        const hasValidEntries = entries.some(e => e.athleteId && e.athleteId.trim() !== '');
        if (hasValidEntries) return;
        
        const nextMatch = getNextScheduledMatch();
        if (!nextMatch) return;
        
        
        // Preencher dados do próximo jogo
        if (nextMatch.competition && nextMatch.competition.trim() !== '') {
            setCompetition(nextMatch.competition);
        }
        
        if (nextMatch.opponent && nextMatch.opponent.trim() !== '') {
            setOpponent(nextMatch.opponent);
        }
        
        if (nextMatch.location && nextMatch.location.trim() !== '') {
            setLocation(nextMatch.location);
        } else {
            setLocation('Mandante');
        }
        
        if (nextMatch.scoreTarget && nextMatch.scoreTarget.trim() !== '') {
            setScoreTarget(nextMatch.scoreTarget);
        }
        
        // Preencher data e hora
        if (nextMatch.date) {
            const newEntries = entries.length > 0 ? entries.map((entry, index) => ({
                ...entry,
                date: nextMatch.date,
                id: index === 0 ? entry.id : Date.now().toString() + index
            })) : [{
                id: Date.now().toString(),
                date: nextMatch.date,
                athleteId: '',
                athleteName: '',
                jerseyNumber: '',
                position: '',
                status: 'Ativo' as const,
                goals: 0,
                goalTimes: [],
                assists: 0,
                passesCorrect: 0,
                passesWrong: 0,
                shotsOn: 0,
                shotsOff: 0,
                tacklesPossession: 0,
                tacklesNoPossession: 0,
                tacklesCounter: 0,
                transitionError: 0,
                card: 'Nenhum' as const,
                rpe: 5,
            }];
            setEntries(newEntries);
        }
        
        // Preencher atletas ativos
        const activePlayers = players.filter(p => {
            if ((p as any).status) {
                return (p as any).status === 'Ativo';
            }
            return true;
        });
        
        if (activePlayers.length > 0 && nextMatch.date) {
            const newEntries = activePlayers.map((player, index) => ({
                id: `${Date.now()}-auto-${index}`,
                date: nextMatch.date,
                athleteId: String(player.id).trim(),
                athleteName: player.name,
                jerseyNumber: player.jerseyNumber,
                position: player.position,
                status: 'Ativo' as const,
                goals: 0,
                goalTimes: [],
                assists: 0,
                passesCorrect: 0,
                passesWrong: 0,
                shotsOn: 0,
                shotsOff: 0,
                tacklesPossession: 0,
                tacklesNoPossession: 0,
                tacklesCounter: 0,
                transitionError: 0,
                card: 'Nenhum' as const,
                rpe: 5,
            }));
            setEntries(newEntries);
            setIsCreatingNew(true);
        }
    }, [championshipMatches, players, initialData, isViewMode]); // Executar quando championshipMatches ou players mudarem
    
    // Preencher automaticamente quando initialData for fornecido (vindo da Tabela de Campeonato)
    useEffect(() => {
        if (initialData) {
            // Preencher dados do header - garantir que competition seja preenchida
            if (initialData.competition && initialData.competition.trim() !== '') {
                setCompetition(initialData.competition);
            } else {
                console.warn('⚠️ Competition não encontrada ou vazia no initialData');
            }
            
            if (initialData.opponent && initialData.opponent.trim() !== '') {
                setOpponent(initialData.opponent);
            }
            
            // Preencher location se disponível
            if (initialData.location && initialData.location.trim() !== '') {
                setLocation(initialData.location);
            } else {
                setLocation('Mandante'); // Padrão
            }
            
            // Preencher Meta de desarmes se disponível
            if (initialData.scoreTarget && initialData.scoreTarget.trim() !== '') {
                setScoreTarget(initialData.scoreTarget);
            }
            
            // Preencher data
            const formattedDate = initialData.date;
            
            // Obter jogadores ativos (não suspensos, não lesionados)
            const activePlayers = players.filter(p => {
                // Verificar se tem status e se está ativo
                if ((p as any).status) {
                    return (p as any).status === 'Ativo';
                }
                // Se não tem status definido, considerar ativo
                return true;
            });

            // Criar entries para todos os jogadores ativos
            const newEntries = activePlayers.map((player, index) => ({
                id: `${Date.now()}-${index}`,
                date: formattedDate,
                athleteId: String(player.id).trim(),
                athleteName: player.name,
                jerseyNumber: player.jerseyNumber,
                position: player.position,
                status: 'Ativo' as const,
                goals: 0,
                goalTimes: [],
                assists: 0,
                passesCorrect: 0,
                passesWrong: 0,
                shotsOn: 0,
                shotsOff: 0,
                tacklesPossession: 0,
                tacklesNoPossession: 0,
                tacklesCounter: 0,
                transitionError: 0,
                card: 'Nenhum' as const,
                rpe: 5,
            }));

            setEntries(newEntries);
            setIsCreatingNew(true); // Abrir formulário de criação
            setViewMode('form'); // Exibir formulário ao vir da Tabela de Campeonato
            
            // Notificar que os dados foram usados (após um pequeno delay para garantir que os estados foram atualizados)
            setTimeout(() => {
                if (onInitialDataUsed) {
                    onInitialDataUsed();
                }
            }, 100);
        }
    }, [initialData, players, onInitialDataUsed]);

    // Auto-preenchimento baseado na data atual: se a data do input corresponder a uma partida da tabela de campeonato
    useEffect(() => {
        // Só executar se não houver initialData (para não sobrescrever dados manualmente selecionados)
        if (initialData) return;
        
        // Só executar se não houver dados já preenchidos (opponent ou competition vazios indicam que não foi preenchido)
        if (opponent.trim() !== '' && competition.trim() !== '') return;
        
        if (!championshipMatches || championshipMatches.length === 0) return;
        if (entries.length === 0) return;
        
        const currentDate = entries[0].date; // Data atual do input
        if (!currentDate) return;
        
        // Função para normalizar datas (remover horário e comparar apenas data)
        const normalizeDate = (dateStr: string): string => {
            if (!dateStr) return '';
            // Se já está no formato YYYY-MM-DD, retorna diretamente
            if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                return dateStr;
            }
            // Tenta parsear como Date e retornar no formato YYYY-MM-DD
            try {
                const date = new Date(dateStr);
                if (isNaN(date.getTime())) return '';
                return toLocalYmd(date);
            } catch {
                return '';
            }
        };
        
        const normalizedCurrentDate = normalizeDate(currentDate);
        if (!normalizedCurrentDate) return;
        
        // Procurar partida na tabela de campeonato com a mesma data
        const matchingMatch = championshipMatches.find(match => {
            const normalizedMatchDate = normalizeDate(match.date);
            return normalizedMatchDate === normalizedCurrentDate;
        });
        
        if (matchingMatch) {
            // Preencher dados automaticamente (garantir que competition seja preenchida sempre que houver)
            if (matchingMatch.competition && matchingMatch.competition.trim() !== '') {
                setCompetition(matchingMatch.competition);
            } else {
                console.warn('⚠️ Competition não encontrada ou vazia na partida:', matchingMatch);
            }
            
            // Preencher opponent apenas se não estiver preenchido
            if (matchingMatch.opponent && matchingMatch.opponent.trim() !== '' && opponent.trim() === '') {
                setOpponent(matchingMatch.opponent);
            }
            
            // Preencher location apenas se não estiver preenchido
            if (location.trim() === '' && matchingMatch.location) {
                setLocation(matchingMatch.location);
            } else if (location.trim() === '') {
                setLocation('Mandante'); // Padrão apenas se location estiver vazio
            }
            
            // Preencher Meta de desarmes se disponível
            if (matchingMatch.scoreTarget && matchingMatch.scoreTarget.trim() !== '' && scoreTarget.trim() === '') {
                setScoreTarget(matchingMatch.scoreTarget);
            }
            
            // Preencher atletas ativos se ainda não houver entries válidas
            const hasValidEntries = entries.some(e => e.athleteId && e.athleteId.trim() !== '');
            if (!hasValidEntries && players.length > 0) {
                const activePlayers = players.filter(p => (p as any).status === 'Ativo');
                if (activePlayers.length > 0) {
                    const newEntries = activePlayers.map((player, index) => ({
                        id: `${Date.now()}-auto-${index}`,
                        date: normalizedCurrentDate,
                        athleteId: String(player.id).trim(),
                        athleteName: player.name,
                        jerseyNumber: player.jerseyNumber,
                        position: player.position,
                        status: 'Ativo' as const,
                        goals: 0,
                        goalTimes: [],
                        assists: 0,
                        passesCorrect: 0,
                        passesWrong: 0,
                        shotsOn: 0,
                        shotsOff: 0,
                        tacklesPossession: 0,
                        tacklesNoPossession: 0,
                        tacklesCounter: 0,
                        transitionError: 0,
                        card: 'Nenhum' as const,
                        rpe: 5,
                    }));
                    setEntries(newEntries);
                }
            }
        }
    }, [entries, championshipMatches, initialData, opponent, competition, location]);

    /** Exibe o horário do gol; remove sufixo legado "(1T)"/"(2T)" sem acrescentar novo sufixo. */
    const formatGoalTimeForSave = (timeString: string): string => {
        if (!timeString || timeString.trim() === '') return '-';
        return timeString.trim().replace(/\s*\([12]T\)/gi, '').trim();
    };

    const handlePlayerSelect = (index: number, playerId: string) => {
        if (!playerId || playerId === '' || playerId === 'Selecione...') {
            // Se seleção foi limpa, resetar campos
            const newEntries = [...entries];
            newEntries[index] = {
                ...newEntries[index],
                athleteId: '',
                athleteName: '',
                jerseyNumber: '',
                position: ''
            };
            setEntries(newEntries);
            return;
        }

        // Normalizar IDs para comparação (remover espaços e converter para string)
        const normalizedPlayerId = String(playerId).trim();
        
        // Tentar encontrar o player de várias formas
        let player = players.find(p => {
            const pId = String(p.id).trim();
            const normalized = normalizedPlayerId;
            return pId === normalized;
        });
        
        // Se não encontrou por comparação exata, tentar comparação mais flexível
        if (!player) {
            player = players.find(p => {
                const pId = String(p.id).trim();
                const normalized = normalizedPlayerId;
                // Tentar comparar como número também
                const asNumber = !isNaN(Number(pId)) && !isNaN(Number(normalized));
                if (asNumber) {
                    return Number(pId) === Number(normalized);
                }
                return false;
            });
        }
        
        // Se ainda não encontrou, tentar por nome (caso o ID esteja errado mas o nome esteja correto)
        if (!player) {
            const selectElement = document.querySelector(`select[data-entry-index="${index}"]`) as HTMLSelectElement;
            if (selectElement) {
                const selectedOption = selectElement.options[selectElement.selectedIndex];
                const playerName = selectedOption.text;
                player = players.find(p => p.name === playerName);
            }
        }
        
        const newEntries = [...entries];
        
        if (player) {
            const finalId = String(player.id).trim();
            newEntries[index] = {
                ...newEntries[index],
                athleteId: finalId, // Garantir que o ID seja string normalizado
                athleteName: player.name,
                jerseyNumber: player.jerseyNumber,
                position: player.position
            };
        } else {
            console.error('❌ ERRO: Atleta não encontrado!', {
                searchedId: normalizedPlayerId,
                availableIds: players.map(p => String(p.id).trim()),
                availableNames: players.map(p => p.name)
            });
            alert(`Erro: Atleta não encontrado no sistema.\n\nID procurado: "${normalizedPlayerId}"\n\nPor favor, verifique se o atleta está cadastrado corretamente.`);
            // Limpar seleção inválida
            newEntries[index] = {
                ...newEntries[index],
                athleteId: '',
                athleteName: '',
                jerseyNumber: '',
                position: ''
            };
        }
        setEntries(newEntries);
    };

    const updateEntry = (index: number, field: keyof ScoutEntry, value: any) => {
        const newEntries = [...entries];
        newEntries[index] = { ...newEntries[index], [field]: value };
        setEntries(newEntries);
    };

    // Funções helper para incrementar/decrementar estatísticas rapidamente (uso em tempo real)
    const incrementStat = (index: number, field: keyof ScoutEntry, max: number = 100) => {
        const newEntries = [...entries];
        const currentValue = (newEntries[index][field] as number) || 0;
        // RPE tem limite máximo de 10
        const maxValue = field === 'rpe' ? 10 : max;
        if (currentValue < maxValue) {
            newEntries[index] = { ...newEntries[index], [field]: currentValue + 1 };
            setEntries(newEntries);
        }
    };

    const decrementStat = (index: number, field: keyof ScoutEntry, min: number = 0) => {
        const newEntries = [...entries];
        const currentValue = (newEntries[index][field] as number) || 0;
        if (currentValue > min) {
            newEntries[index] = { ...newEntries[index], [field]: currentValue - 1 };
            setEntries(newEntries);
        }
    };

    // Função para registrar estatística via botão (método dinâmico)
    const handleStatButtonClick = (statField: keyof ScoutEntry) => {
        if (isViewMode) {
            alert('A partida está salva e bloqueada para edição.');
            return;
        }
        if (!selectedPlayerId) {
            alert('Selecione um jogador primeiro!');
            return;
        }

        // Caso especial: GOL - registrar com tempo do cronômetro
        if (statField === 'goals') {
            const currentTime = formatEventTime(elapsedTime);
            // Encontrar o índice do entry correspondente ao jogador selecionado
            let entryIndex = entries.findIndex(e => String(e.athleteId).trim() === String(selectedPlayerId).trim());
            
            if (entryIndex === -1) {
                // Se não encontrar, criar um novo entry
                const player = players.find(p => String(p.id).trim() === String(selectedPlayerId).trim());
                if (!player) return;

                const newEntry: ScoutEntry = {
                    id: Date.now().toString(),
                    date: entries[0]?.date || getTodayLocalYmd(),
                    athleteId: String(player.id).trim(),
                    athleteName: player.name,
                    jerseyNumber: player.jerseyNumber,
                    position: player.position,
                    status: 'Ativo',
                    goals: 1,
                    goalTimes: [{
                        id: Date.now().toString(),
                        time: currentTime,
                        method: '' // Método pode ser adicionado depois se necessário
                    }],
                    assists: 0,
                    passesCorrect: 0,
                    passesWrong: 0,
                    shotsOn: 0,
                    shotsOff: 0,
                    tacklesPossession: 0,
                    tacklesNoPossession: 0,
                    tacklesCounter: 0,
                    transitionError: 0,
                    card: 'Nenhum',
                    rpe: 5,
                };
                setEntries([...entries, newEntry]);
            } else {
                // Adicionar gol com tempo do cronômetro ao entry existente
                const newEntries = [...entries];
                const newGoalTime: GoalTime = {
                    id: Date.now().toString(),
                    time: currentTime,
                    method: '' // Método pode ser adicionado depois se necessário
                };
                newEntries[entryIndex].goalTimes = [...newEntries[entryIndex].goalTimes, newGoalTime];
                newEntries[entryIndex].goals = newEntries[entryIndex].goalTimes.length;
                setEntries(newEntries);
            }
            return; // Já registrou o gol, não precisa incrementar mais
        }

        // Encontrar o índice do entry correspondente ao jogador selecionado
        let entryIndex = entries.findIndex(e => String(e.athleteId).trim() === String(selectedPlayerId).trim());
        
        if (entryIndex === -1) {
            // Se não encontrar, criar um novo entry
            const player = players.find(p => String(p.id).trim() === String(selectedPlayerId).trim());
            if (!player) return;

            const newEntry: ScoutEntry = {
                id: Date.now().toString(),
                date: entries[0]?.date || getTodayLocalYmd(),
                athleteId: String(player.id).trim(),
                athleteName: player.name,
                jerseyNumber: player.jerseyNumber,
                position: player.position,
                status: 'Ativo',
                goals: 0,
                goalTimes: [],
                assists: 0,
                passesCorrect: 0,
                passesWrong: 0,
                shotsOn: 0,
                shotsOff: 0,
                tacklesPossession: 0,
                tacklesNoPossession: 0,
                tacklesCounter: 0,
                transitionError: 0,
                card: 'Nenhum',
                rpe: 5,
            };
            // Para RPE, valor inicial é 5, para outras estatísticas é 1
            (newEntry as unknown as Record<string, number | string>)[statField] = statField === 'rpe' ? 5 : 1;
            setEntries([...entries, newEntry]);
        } else {
            // Incrementar a estatística do jogador selecionado
            incrementStat(entryIndex, statField);
        }
    };

    // Função para decrementar estatística específica
    const handleStatButtonDecrement = (statField: keyof ScoutEntry) => {
        if (isViewMode || !selectedPlayerId) {
            return;
        }

        // Encontrar o índice do entry correspondente ao jogador selecionado
        const entryIndex = entries.findIndex(e => String(e.athleteId).trim() === String(selectedPlayerId).trim());
        
        if (entryIndex === -1) return;

        // Decrementar a estatística específica
        decrementStat(entryIndex, statField);
    };

    // Função para registrar cartão (amarelo ou vermelho)
    const handleCardClick = (cardType: 'Amarelo' | 'Vermelho') => {
        if (isViewMode) {
            alert('A partida está salva e bloqueada para edição.');
            return;
        }
        if (!selectedPlayerId) {
            alert('Selecione um jogador primeiro!');
            return;
        }

        // Encontrar o índice do entry correspondente ao jogador selecionado
        let entryIndex = entries.findIndex(e => String(e.athleteId).trim() === String(selectedPlayerId).trim());
        
        if (entryIndex === -1) {
            // Se não encontrar, criar um novo entry
            const player = players.find(p => String(p.id).trim() === String(selectedPlayerId).trim());
            if (!player) return;

            const newEntry: ScoutEntry = {
                id: Date.now().toString(),
                date: entries[0]?.date || getTodayLocalYmd(),
                athleteId: String(player.id).trim(),
                athleteName: player.name,
                jerseyNumber: player.jerseyNumber,
                position: player.position,
                status: 'Ativo',
                goals: 0,
                goalTimes: [],
                assists: 0,
                passesCorrect: 0,
                passesWrong: 0,
                shotsOn: 0,
                shotsOff: 0,
                tacklesPossession: 0,
                tacklesNoPossession: 0,
                tacklesCounter: 0,
                transitionError: 0,
                card: cardType === 'Amarelo' ? 'Amarelo' : 'Vermelho',
                rpe: 5,
            };
            setEntries([...entries, newEntry]);
        } else {
            // Atualizar cartão do jogador selecionado
            const newEntries = [...entries];
            const currentCard = newEntries[entryIndex].card;
            
            // Lógica de cartões com conversão automática de 2 amarelos = vermelho
            if (cardType === 'Amarelo') {
                if (currentCard === 'Nenhum') {
                    newEntries[entryIndex].card = 'Amarelo';
                } else if (currentCard === 'Amarelo') {
                    // 2 amarelos = vermelho automático
                    newEntries[entryIndex].card = 'Amarelo/Amarelo/Vermelho';
                    alert(`⚠️ ${newEntries[entryIndex].athleteName} recebeu 2 cartões amarelos e foi automaticamente expulso!`);
                } else if (currentCard === 'Amarelo/Vermelho' || currentCard === 'Amarelo/Amarelo/Vermelho') {
                    // Já tem vermelho, não pode receber mais amarelos
                    alert('Este jogador já foi expulso e não pode receber mais cartões.');
                    return;
                } else if (currentCard === 'Vermelho') {
                    // Já tem vermelho direto, não pode receber amarelo
                    alert('Este jogador já foi expulso e não pode receber mais cartões.');
                    return;
                } else {
                    newEntries[entryIndex].card = 'Amarelo';
                }
            } else if (cardType === 'Vermelho') {
                if (currentCard === 'Nenhum') {
                    newEntries[entryIndex].card = 'Vermelho';
                } else if (currentCard === 'Amarelo') {
                    newEntries[entryIndex].card = 'Amarelo/Vermelho';
                } else if (currentCard === 'Amarelo/Vermelho' || currentCard === 'Amarelo/Amarelo/Vermelho' || currentCard === 'Vermelho') {
                    // Já tem vermelho, não pode receber mais
                    alert('Este jogador já foi expulso e não pode receber mais cartões.');
                    return;
                } else {
                    newEntries[entryIndex].card = 'Vermelho';
                }
            }
            
            setEntries(newEntries);
        }
    };


    const addGoalTime = (index: number) => {
        const newEntries = [...entries];
        const newGoalTime: GoalTime = {
            id: Date.now().toString(),
            time: '',
            method: ''
        };
        newEntries[index].goalTimes = [...newEntries[index].goalTimes, newGoalTime];
        // Atualizar contador de gols
        newEntries[index].goals = newEntries[index].goalTimes.length;
        setEntries(newEntries);
    };

    const removeGoalTime = (entryIndex: number, goalTimeId: string) => {
        const newEntries = [...entries];
        newEntries[entryIndex].goalTimes = newEntries[entryIndex].goalTimes.filter(gt => gt.id !== goalTimeId);
        // Atualizar contador de gols
        newEntries[entryIndex].goals = newEntries[entryIndex].goalTimes.length;
        setEntries(newEntries);
    };

    const updateGoalTime = (entryIndex: number, goalTimeId: string, time: string) => {
        const newEntries = [...entries];
        const goalTime = newEntries[entryIndex].goalTimes.find(gt => gt.id === goalTimeId);
        if (goalTime) {
            goalTime.time = time;
            setEntries(newEntries);
        }
    };

    const updateGoalMethod = (entryIndex: number, goalTimeId: string, method: string) => {
        const newEntries = [...entries];
        const goalTime = newEntries[entryIndex].goalTimes.find(gt => gt.id === goalTimeId);
        if (goalTime) {
            goalTime.method = method;
            setEntries(newEntries);
        }
    };

    const addGoalConceded = () => {
        const currentTime = formatEventTime(elapsedTime);
        const newGoalConceded: GoalConceded = {
            id: Date.now().toString() + Math.random(),
            time: currentTime, // Usar tempo atual do cronômetro
            method: ''
        };
        setGoalsConceded([...goalsConceded, newGoalConceded]);
        // Resetar flag quando novo gol é adicionado
        setGoalsConcededSaved(false);
    };

    const removeGoalConceded = (goalConcededId: string) => {
        const newGoalsConceded = goalsConceded.filter(gc => gc.id !== goalConcededId);
        setGoalsConceded(newGoalsConceded);
        // Resetar flag quando gol é removido
        setGoalsConcededSaved(false);
    };

    const updateGoalConcededTime = (goalConcededId: string, time: string) => {
        const newGoalsConceded = goalsConceded.map(gc => 
            gc.id === goalConcededId ? { ...gc, time } : gc
        );
        setGoalsConceded(newGoalsConceded);
        // Resetar flag quando tempo é alterado
        if (goalsConcededSaved) {
            setGoalsConcededSaved(false);
        }
    };

    const updateGoalConcededMethod = (goalConcededId: string, method: string) => {
        const newGoalsConceded = goalsConceded.map(gc => 
            gc.id === goalConcededId ? { ...gc, method } : gc
        );
        setGoalsConceded(newGoalsConceded);
        // Resetar flag quando método é alterado
        if (goalsConcededSaved) {
            setGoalsConcededSaved(false);
        }
    };

    const handleSaveGoalsConceded = () => {
        // Validar que pelo menos um gol tomado tem tempo preenchido
        const hasValidGoals = goalsConceded.some(gc => gc.time && gc.time.trim() !== '');
        
        if (goalsConceded.length > 0 && !hasValidGoals) {
            alert("Por favor, preencha pelo menos o minuto de um gol tomado antes de salvar.");
            return;
        }

        // Validar que todos os gols com tempo têm método
        const goalsWithoutMethod = goalsConceded.filter(gc => gc.time && gc.time.trim() !== '' && (!gc.method || gc.method.trim() === ''));
        if (goalsWithoutMethod.length > 0) {
            const confirmSave = confirm(`${goalsWithoutMethod.length} gol(is) tomado(s) não tem método selecionado. Deseja salvar mesmo assim?`);
            if (!confirmSave) {
                return;
            }
        }

        setGoalsConcededSaved(true);
        alert(`✅ ${goalsConceded.length} gol(is) tomado(s) salvo(s) com sucesso! Agora você pode salvar a partida completa.`);
    };

    // Funções para gerenciar Entradas e Saídas (TimeControl)
    const loadTimeControls = async (matchId: string) => {
        if (!matchId) return;
        try {
            setIsLoadingTimeControls(true);
            const existing = await timeControlsApi.getByMatchId(matchId);
            setTimeControls(existing);
            setCurrentMatchId(matchId);
        } catch (error) {
            console.error('Erro ao carregar controles de tempo:', error);
            setTimeControls([]);
        } finally {
            setIsLoadingTimeControls(false);
        }
    };

    const handleTimeModalConfirm = (minute: number, second: number) => {
        if (!selectedPlayerId || !currentMatchId) return;
        
        const timeString = `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
        
        setTimeControls(prev => {
            const existing = prev.find(tc => tc.playerId === selectedPlayerId && tc.matchId === currentMatchId);
            
            if (existing) {
                // Atualizar time control existente
                const updated = { ...existing };
                if (timeModalType === 'entry') {
                    // Adicionar nova entrada
                    const lastEntry = updated.timeEntries[updated.timeEntries.length - 1];
                    if (lastEntry && !lastEntry.entryTime) {
                        // Preencher entrada vazia
                        lastEntry.entryTime = timeString;
                    } else {
                        // Adicionar nova entrada
                        updated.timeEntries.push({ entryTime: timeString, exitTime: undefined });
                    }
                } else {
                    // Adicionar saída na última entrada sem saída
                    const lastEntry = updated.timeEntries[updated.timeEntries.length - 1];
                    if (lastEntry && lastEntry.entryTime && !lastEntry.exitTime) {
                        lastEntry.exitTime = timeString;
                    }
                }
                return prev.map(tc => tc.id === existing.id ? updated : tc);
            } else {
                // Criar novo time control
                const player = players.find(p => String(p.id).trim() === selectedPlayerId);
                if (!player) return prev;
                
                const newTimeControl: PlayerTimeControl = {
                    id: `${currentMatchId}-${selectedPlayerId}`,
                    matchId: currentMatchId,
                    playerId: selectedPlayerId,
                    timeEntries: timeModalType === 'entry' 
                        ? [{ entryTime: timeString, exitTime: undefined }]
                        : [{ entryTime: '', exitTime: timeString }],
                    totalTime: 0
                };
                return [...prev, newTimeControl];
            }
        });
    };

    const handleSaveTimeControls = async () => {
        if (!currentMatchId || timeControls.length === 0) {
            alert('Nenhum controle de tempo para salvar.');
            return;
        }

        try {
            await timeControlsApi.saveForMatch(currentMatchId, timeControls);
            alert(`✅ ${timeControls.length} controle(s) de tempo salvo(s) com sucesso!`);
        } catch (error) {
            console.error('Erro ao salvar controles de tempo:', error);
            alert('❌ Erro ao salvar controles de tempo. Verifique o console.');
        }
    };

    const handleEntryButtonClick = () => {
        if (!selectedPlayerId) {
            alert('Selecione um jogador primeiro.');
            return;
        }
        if (!currentMatchId) {
            alert('Salve a partida primeiro para registrar entradas e saídas.');
            return;
        }
        setTimeModalType('entry');
        setShowTimeModal(true);
    };

    const handleExitButtonClick = () => {
        if (!selectedPlayerId) {
            alert('Selecione um jogador primeiro.');
            return;
        }
        if (!currentMatchId) {
            alert('Salve a partida primeiro para registrar entradas e saídas.');
            return;
        }
        setTimeModalType('exit');
        setShowTimeModal(true);
    };

    const addRow = () => {
        const lastEntry = entries[entries.length - 1];
        setEntries([...entries, { 
            ...lastEntry, 
            id: Date.now().toString(), 
            athleteId: '', 
            athleteName: '', 
            jerseyNumber: '', 
            position: '', 
            goals: 0, 
            goalTimes: [],
            assists: 0, 
            passesCorrect: 0, 
            passesWrong: 0, 
            shotsOn: 0, 
            shotsOff: 0, 
            tacklesPossession: 0, 
            tacklesNoPossession: 0, 
            tacklesCounter: 0, 
            transitionError: 0, 
            card: 'Nenhum', 
            rpe: 5
        }]);
    };

    const removeRow = (index: number) => {
        if (entries.length > 1) {
            setEntries(entries.filter((_, i) => i !== index));
        }
    };

    const toggleMatchExpanded = (matchId: string) => {
        setExpandedMatches(prev => {
            const newSet = new Set(prev);
            if (newSet.has(matchId)) {
                newSet.delete(matchId);
            } else {
                newSet.add(matchId);
            }
            return newSet;
        });
    };

    const handleSave = async () => {
        if (!opponent) {
            alert("Por favor, informe o adversário.");
            return;
        }

        if (!competition) {
            alert("Por favor, selecione a competição.");
            return;
        }

        if (!location) {
            alert("Por favor, selecione o local (Mandante/Visitante).");
            return;
        }

        // Validar que há pelo menos um atleta válido (com ID E nome)
        const hasValidEntries = entries.some(entry => 
            entry.athleteId && entry.athleteId.trim() !== '' && 
            entry.athleteName && entry.athleteName.trim() !== ''
        );
        if (!hasValidEntries) {
            alert("Por favor, selecione pelo menos um atleta válido antes de salvar.");
            return;
        }

        // Validar que gols tomados foram salvos (se houver gols tomados)
        if (goalsConceded.length > 0 && !goalsConcededSaved) {
            alert("Por favor, clique em 'Salvar Gols Tomados' antes de salvar a partida completa.");
            return;
        }

        // Verificar regras de suspensão do campeonato (avisos informativos)
        const suspensionWarnings: string[] = [];
        if (competition) {
            // Carregar campeonatos do localStorage
            const savedChampionships = championships;
            const championship = savedChampionships.find((c: any) => c.name === competition);
            
            if (championship && championship.suspensionRules) {
                const rules = championship.suspensionRules;
                
                // Contar cartões por jogador nesta partida
                entries.forEach(entry => {
                    if (!entry.athleteId || !entry.athleteName) return;
                    
                    const yellowCards = entry.card.includes('Amarelo') ? 1 : 0;
                    const redCards = entry.card.includes('Vermelho') ? 1 : 0;
                    
                    // Verificar se jogador recebeu cartão vermelho
                    if (redCards > 0) {
                        suspensionWarnings.push(
                            `⚠️ ${entry.athleteName} recebeu cartão vermelho e será suspenso por ${rules.redCardSuspension} jogo(s)`
                        );
                    }
                    
                    // Verificar acumulação de amarelos (se houver histórico)
                    // Nota: Para uma implementação completa, seria necessário rastrear histórico de cartões
                    // Por enquanto, apenas avisar sobre cartões nesta partida
                    if (yellowCards > 0 && rules.yellowCardsForSuspension) {
                        const remaining = rules.yellowCardsForSuspension - yellowCards;
                        if (remaining <= 1) {
                            suspensionWarnings.push(
                                `⚠️ ${entry.athleteName} está próximo da suspensão por acumulação de amarelos (${yellowCards}/${rules.yellowCardsForSuspension})`
                            );
                        }
                    }
                });
            }
        }
        
        // Mostrar avisos se houver (não bloqueia o salvamento)
        if (suspensionWarnings.length > 0) {
            const warningsText = suspensionWarnings.join('\n');
            alert(`Avisos de Suspensão:\n\n${warningsText}\n\nVocê pode continuar salvando a partida.`);
        }

        if (!onSave) {
            console.error('❌ Erro: onSave não está definido');
            alert("Erro: Função de salvamento não disponível. Recarregue a página.");
            return;
        }

        // Aggregate Team Stats
        const teamStats: MatchStats = entries.reduce((acc, entry) => {
            acc.goals += entry.goals;
            acc.assists += entry.assists;
            acc.passesCorrect += entry.passesCorrect;
            acc.passesWrong += entry.passesWrong;
            acc.shotsOnTarget += entry.shotsOn;
            acc.shotsOffTarget += entry.shotsOff;
            acc.tacklesWithBall += entry.tacklesPossession;
            acc.tacklesWithoutBall += entry.tacklesNoPossession;
            acc.tacklesCounterAttack += entry.tacklesCounter;
            acc.transitionErrors += entry.transitionError;
            
            // Cards logic
            if (entry.card !== 'Nenhum') {
                if (entry.card.includes('Amarelo')) acc.yellowCards = (acc.yellowCards ?? 0) + 1;
                if (entry.card.includes('Vermelho')) acc.redCards = (acc.redCards ?? 0) + 1;
            }
            
            // Accumulate RPE for average
            acc.rpeMatch = (acc.rpeMatch ?? 0) + entry.rpe;

            return acc;
        }, {
            goals: 0,
            assists: 0,
            passesCorrect: 0,
            passesWrong: 0,
            shotsOnTarget: 0,
            shotsOffTarget: 0,
            tacklesWithBall: 0,
            tacklesWithoutBall: 0,
            tacklesCounterAttack: 0,
            transitionErrors: 0,
            minutesPlayed: 40,
            goalsConceded: goalsConceded.length,
            yellowCards: 0,
            redCards: 0,
            rpeMatch: 0,
            goalsScoredOpenPlay: 0,
            goalsScoredSetPiece: 0,
            goalsConcededOpenPlay: 0,
            goalsConcededSetPiece: 0,
        } as MatchStats);

        // Finalize averages
        teamStats.rpeMatch = parseFloat(((teamStats.rpeMatch ?? 0) / entries.length).toFixed(1));
        
        // Processar métodos dos gols feitos
        const goalMethodsScored: Record<string, number> = {};
        entries.forEach(entry => {
            entry.goalTimes.forEach(goalTime => {
                if (goalTime.method && goalTime.method.trim() !== '') {
                    goalMethodsScored[goalTime.method] = (goalMethodsScored[goalTime.method] || 0) + 1;
                }
            });
        });
        teamStats.goalMethodsScored = goalMethodsScored;
        
        // Processar métodos dos gols tomados
        const goalMethodsConceded: Record<string, number> = {};
        goalsConceded.forEach(goalConceded => {
            if (goalConceded.method && goalConceded.method.trim() !== '') {
                goalMethodsConceded[goalConceded.method] = (goalMethodsConceded[goalConceded.method] || 0) + 1;
            }
        });
        teamStats.goalMethodsConceded = goalMethodsConceded;
        
        // Atualizar total de gols tomados baseado no array
        teamStats.goalsConceded = goalsConceded.length;
        
        // Calcular resultado automaticamente baseado em gols feitos vs tomados
        const totalGoalsScored = teamStats.goals;
        const totalGoalsConceded = goalsConceded.length;
        let calculatedResult: 'Vitória' | 'Derrota' | 'Empate' = 'Empate';
        if (totalGoalsScored > totalGoalsConceded) {
            calculatedResult = 'Vitória';
        } else if (totalGoalsConceded > totalGoalsScored) {
            calculatedResult = 'Derrota';
        } else {
            calculatedResult = 'Empate';
        }
        
        // Salvar tempos reais dos gols feitos (agregar de todos os jogadores)
        // Salvar com período formatado para facilitar o parse depois
        const allGoalTimes: Array<{ time: string; method?: string }> = [];
        entries.forEach(entry => {
            entry.goalTimes.forEach(goalTime => {
                if (goalTime.time && goalTime.time.trim() !== '') {
                    // Formatar o tempo com período antes de salvar
                    const formattedTime = formatGoalTimeForSave(goalTime.time);
                    allGoalTimes.push({
                        time: formattedTime,
                        method: goalTime.method && goalTime.method.trim() !== '' ? goalTime.method.trim() : undefined
                    });
                }
            });
        });
        teamStats.goalTimes = allGoalTimes.length > 0 ? allGoalTimes : undefined;
        
        // Salvar tempos reais dos gols tomados (com período formatado)
        const allGoalsConcededTimes: Array<{ time: string; method?: string }> = [];
        goalsConceded.forEach(goalConceded => {
            if (goalConceded.time && goalConceded.time.trim() !== '') {
                // Formatar o tempo com período antes de salvar
                const formattedTime = formatGoalTimeForSave(goalConceded.time);
                allGoalsConcededTimes.push({
                    time: formattedTime,
                    method: goalConceded.method && goalConceded.method.trim() !== '' ? goalConceded.method.trim() : undefined
                });
            }
        });
        teamStats.goalsConcededTimes = allGoalsConcededTimes.length > 0 ? allGoalsConcededTimes : undefined;
        
        // Simple heuristic for origin breakdown (mantido para compatibilidade)
        teamStats.goalsScoredOpenPlay = teamStats.goals;
        teamStats.goalsConcededOpenPlay = goalsConceded.length;

        // Create Player Stats Map
        const playerStats: Record<string, MatchStats> = {};
        entries.forEach(entry => {
            // Validar que há um athleteId válido E que o atleta foi encontrado (tem nome)
            if (entry.athleteId && entry.athleteId.trim() !== '' && entry.athleteName && entry.athleteName.trim() !== '') {
                // Normalizar ID do atleta
                const normalizedPlayerId = String(entry.athleteId).trim();
                
                // Processar métodos dos gols feitos por este jogador individualmente
                const playerGoalMethodsScored: Record<string, number> = {};
                entry.goalTimes.forEach(goalTime => {
                    if (goalTime.method && goalTime.method.trim() !== '') {
                        playerGoalMethodsScored[goalTime.method] = (playerGoalMethodsScored[goalTime.method] || 0) + 1;
                    }
                });
                
                // Criar objeto playerStats com todas as informações do Input de Dados
                const playerStat: MatchStats = {
                    goals: entry.goals,
                    assists: entry.assists,
                    passesCorrect: entry.passesCorrect,
                    passesWrong: entry.passesWrong,
                    shotsOnTarget: entry.shotsOn,
                    shotsOffTarget: entry.shotsOff,
                    tacklesWithBall: entry.tacklesPossession,
                    tacklesWithoutBall: entry.tacklesNoPossession,
                    tacklesCounterAttack: entry.tacklesCounter,
                    transitionErrors: entry.transitionError,
                    minutesPlayed: 40,
                    goalsConceded: 0,
                    yellowCards: entry.card.includes('Amarelo') ? 1 : 0,
                    redCards: entry.card.includes('Vermelho') ? 1 : 0,
                    rpeMatch: entry.rpe,
                    goalsScoredOpenPlay: entry.goals,
                    goalsScoredSetPiece: 0,
                    goalsConcededOpenPlay: 0,
                    goalsConcededSetPiece: 0,
                    goalMethodsScored: Object.keys(playerGoalMethodsScored).length > 0 ? playerGoalMethodsScored : undefined,
                    goalMethodsConceded: undefined // Gols tomados são do time, não individuais
                };
                
                // Adicionar informações adicionais do jogador para uso no TimeControl
                // (usando type assertion para adicionar campos extras que não estão no tipo MatchStats)
                (playerStat as any).playerName = entry.athleteName;
                (playerStat as any).position = entry.position;
                (playerStat as any).jerseyNumber = entry.jerseyNumber;
                
                playerStats[normalizedPlayerId] = playerStat;
            }
        });

        // Validar que teamStats está completo antes de salvar
        if (!teamStats || typeof teamStats.minutesPlayed === 'undefined') {
            console.error('❌ Erro: teamStats inválido:', teamStats);
            alert('Erro ao preparar dados para salvamento. Verifique o console para mais detalhes.');
            return;
        }

        const newMatch: MatchRecord = {
            id: Date.now().toString(),
            competition: competition,
            date: entries[0].date,
            goalsFor: teamStats.goals,
            goalsAgainst: goalsConceded.length,
            opponent: opponent,
            result: calculatedResult === 'Vitória' ? 'V' : calculatedResult === 'Derrota' ? 'D' : 'E',
            location: location.trim() || undefined,
            scoreTarget: scoreTarget.trim() || undefined,
            teamStats: teamStats,
            playerStats: playerStats,
            status: 'encerrado',
        };

        try {
        const saved = await Promise.resolve(onSave(newMatch));
        if (!saved) return;

        // Definir match ID atual e carregar time controls
        setCurrentMatchId(newMatch.id);
        loadTimeControls(newMatch.id);
        
        // Bloquear para edição após salvar
        setSavedMatchId(newMatch.id);
        setIsViewMode(true);
        setIsCreatingNew(false);
        setExpandedMatches(new Set([newMatch.id])); // Expandir a partida recém-salva
        
            // Reset necessary fields apenas se salvamento for bem-sucedido
        setOpponent('');
            setCompetition('');
            setLocation('');
            setMatchResult('Sem informação');
            setGoalsConceded([]);
            setGoalsConcededSaved(false);
            
            // Limpar entries mas manter pelo menos uma linha
            setEntries([{
                id: Date.now().toString(),
                date: getTodayLocalYmd(),
                athleteId: '',
                athleteName: '',
                jerseyNumber: '',
                position: '',
                status: 'Ativo',
                goals: 0,
                goalTimes: [],
                assists: 0,
                passesCorrect: 0,
                passesWrong: 0,
                shotsOn: 0,
                shotsOff: 0,
                tacklesPossession: 0,
                tacklesNoPossession: 0,
                tacklesCounter: 0,
                transitionError: 0,
                card: 'Nenhum',
                rpe: 5
            }]);
        } catch (error) {
            console.error('❌ Erro ao salvar partida:', error);
            if (isTrialExpiredSaveError(error)) {
                setTrialExpiredNotice(true);
                return;
            }
            if (isEmailNotVerifiedSaveError(error)) {
                notifyEmailNotVerifiedMatchSave();
                return;
            }
            if (isEmptyUnionEventLogError(error)) {
                alert(EMPTY_UNION_EVENT_LOG_MESSAGE);
                return;
            }
            alert('Erro ao salvar partida. Verifique o console para mais detalhes.');
        }
    };

    // Formatar data para exibição de forma segura (sem deslocamento de fuso)
    const formatDate = (dateStr: string) => formatDateSafe(dateStr);
    
    // Calcular placar em tempo real
    const totalGoalsScored = useMemo(() => {
        return entries.reduce((sum, entry) => sum + entry.goals, 0);
    }, [entries]);
    
    const totalGoalsConceded = goalsConceded.length;
    const scoreDifference = totalGoalsScored - totalGoalsConceded;
    
    // Mensagem de status baseada no placar
    const getScoreMessage = () => {
        if (scoreDifference > 0) {
            return { text: 'Vantagem', color: 'text-green-400', bgColor: 'bg-green-400/20', borderColor: 'border-green-400' };
        } else if (scoreDifference === 0) {
            return { text: 'Empatado', color: 'text-yellow-400', bgColor: 'bg-yellow-400/20', borderColor: 'border-yellow-400' };
        } else {
            return { text: 'Desvantagem', color: 'text-red-400', bgColor: 'bg-red-400/20', borderColor: 'border-red-400' };
        }
    };
    
    const scoreMessage = getScoreMessage();
    const teamName = resolveLiveTeamName(teams);

    const normalizeMatchText = (value: string | undefined) =>
        (value || '').trim().toLowerCase().replace(/\s+/g, ' ');

    const getMatchBaseKey = (
        date: string | undefined,
        opponent: string | undefined,
        competition?: string
    ) => {
        if (!date) return '';
        const dStr = date.slice(0, 10);
        return `${dStr}_${normalizeMatchText(opponent)}_${normalizeMatchText(competition)}`;
    };

    // Função para verificar se uma partida não foi executada
    const isMatchNotExecuted = (match: MatchRecord | null): boolean => {
        if (!match) return false;
        // Coleta finalizada abre a análise, mesmo em 0 a 0 e sem lance.
        if (isMatchFinalizedForScout(match) || !canStartScoutAgain(match)) return false;
        
        // Verificar se é uma partida programada que foi salva mas não executada
        // Uma partida não executada tem teamStats zerados ou inexistentes
        if (!match.teamStats) return true;
        
        // Verificar se todas as estatísticas principais estão zeradas
        const hasNoStats = 
            match.teamStats.goals === 0 &&
            match.teamStats.assists === 0 &&
            match.teamStats.passesCorrect === 0 &&
            match.teamStats.passesWrong === 0 &&
            match.teamStats.shotsOnTarget === 0 &&
            match.teamStats.shotsOffTarget === 0 &&
            match.teamStats.tacklesWithBall === 0 &&
            match.teamStats.tacklesWithoutBall === 0 &&
            match.teamStats.tacklesCounterAttack === 0 &&
            match.teamStats.transitionErrors === 0 &&
            Object.keys(match.playerStats || {}).length === 0;
        
        return hasNoStats;
    };

    const getSavedMatchStatus = (match: MatchRecord): 'disponivel' | 'incompleto' | 'finalizado' =>
        calendarBadgeForSavedMatch(match);

    /** Calendário Dados do jogo: Disponível → Incompleto → Finalizado (verde / amarelo / vermelho) */
    const getMatchStatus = (
        item: CalendarMatchItem,
        scheduledBaseCounts: Map<string, number>
    ): 'disponivel' | 'incompleto' | 'finalizado' => {
        if (item.type === 'scheduled') {
            const linkedSaved = findSavedMatchForAgenda(item as ChampionshipMatch, matches || [], championshipMatches);
            return calendarBadgeForScheduled(linkedSaved as MatchRecord | null);
        }

        if (item.type === 'saved') {
            return getSavedMatchStatus(item as MatchRecord);
        }

        return 'disponivel';
    };

    const calendarStatusSortOrder: Record<'disponivel' | 'incompleto' | 'finalizado', number> = {
        disponivel: 0,
        incompleto: 1,
        finalizado: 2,
    };

    const scheduledBaseCounts = useMemo(() => {
        const counts = new Map<string, number>();
        championshipMatches.forEach((cm) => {
            const base = getMatchBaseKey(cm.date, cm.opponent, cm.competition);
            if (!base) return;
            counts.set(base, (counts.get(base) || 0) + 1);
        });
        return counts;
    }, [championshipMatches]);

    // Partidas unificadas (salvas + programadas) filtradas por intervalo de datas
    // Deduplica: se uma programada já tem uma versão salva (mesma data+adversário), mostra só a salva
    const filteredMatches = useMemo((): CalendarMatchItem[] => {
        const saved: CalendarMatchItem[] = dropUncollectedFixtureShells(matches).map((m) => ({ ...m, type: 'saved' as const }));

        const scheduled: CalendarMatchItem[] = championshipMatches
            .filter((cm) => !findSavedMatchForAgenda(cm, matches || [], championshipMatches))
            .map((m) => ({ ...m, type: 'scheduled' as const }));

        const all: CalendarMatchItem[] = [...saved, ...scheduled];

        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        return all
            .filter((match) => {
                const matchDate = new Date(match.date);
                matchDate.setHours(12, 0, 0, 0);
                return matchDate >= start && matchDate <= end;
            })
            .sort((a, b) => {
                const sa = getMatchStatus(a, scheduledBaseCounts);
                const sb = getMatchStatus(b, scheduledBaseCounts);
                const tier = calendarStatusSortOrder[sa] - calendarStatusSortOrder[sb];
                if (tier !== 0) return tier;
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            });
    }, [matches, championshipMatches, scheduledBaseCounts, startDate, endDate]);


    const handleResetToCurrentMonth = () => {
        const now = new Date();
        setStartDate(toLocalYmd(new Date(now.getFullYear(), now.getMonth(), 1)));
        setEndDate(toLocalYmd(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
    };

    const agendaIdForFixture = (date?: string, opponent?: string, time?: string, competition?: string) =>
        findAgendaForFixture(
            { date: date || '', opponent: opponent || '', time, competition },
            championshipMatches
        )?.id;

    const scheduledPeerCount = (date?: string, opponent?: string, competition?: string) =>
        championshipMatches.filter((cm) =>
            sameFixtureBase(cm, { date, opponent, competition })
        ).length;

    const openRealtimeScout = (realtimeScoutData: {
        matchId?: string;
        agendaMatchId?: string;
        date: string;
        opponent: string;
        competition?: string;
        time?: string;
        scheduledBaseCount?: number;
        location?: string;
        players: Player[];
        teams: Team[];
        matchType: MatchType;
        extraTimeMinutes: number;
        selectedPlayerIds?: string[];
        lineup?: {
            players: string[];
            bench: string[];
            ballPossessionStart: 'us' | 'opponent';
            selectedPlayerIds?: string[];
        };
    }) => {
        markExplicitScoutStart();
        localStorage.setItem(
            'realtimeScoutData',
            JSON.stringify({ ...realtimeScoutData, explicitStart: true })
        );
        window.location.assign('/scout-realtime');
    };

    const beginPrepSession = (
        lineup: { players?: string[]; selectedPlayerIds?: string[] } | null | undefined
    ) => {
        const session = ++prepSessionRef.current;
        const ids = prepSquadIdsFromLineup(lineup);
        prepSignatureBySessionRef.current.set(session, prepSelectionSignature(ids));
        prepEverBySessionRef.current.set(session, ids.length > 0);
    };

    const handleMatchClick = (item: CalendarMatchItem) => {
        setCollectionType(null);
        setShowPostMatchSheet(false);
        if (item.type === 'saved') {
            const m = item as MatchRecord;
            setSelectedMatch(m);
            // Partida ainda não executada fica no calendário. A rota própria é da análise.
            onAnalysisRouteChange?.(isMatchNotExecuted(m) ? null : String(m.id));
            if (!isMatchNotExecuted(m)) markReturnToGameList();
            setSelectedScheduledMatch(null);
            setSelectedPlayersForMatch(new Set(prepSquadIdsFromLineup(m.lineup)));
            setPrepCourtIds((m.lineup?.players ?? []).map((id) => String(id).trim()).filter(Boolean).slice(0, 5));
            setPrepBallStart(m.lineup?.ballPossessionStart === 'opponent' ? 'opponent' : 'us');
            beginPrepSession(m.lineup);
            setShowRealtimePrepForSavedMatch(isMatchNotExecuted(m) || prepReopenTarget(m) === 'preparation');
            setCollectionType(null);
            setViewMode('analysis');
        } else {
            const cm = item as ChampionshipMatch & { type: 'scheduled' };
            const linked = findSavedMatchForAgenda(cm, matches || [], championshipMatches);
            setSelectedScheduledMatch(cm);
            setSelectedMatch(null);
            setSelectedPlayersForMatch(new Set(prepSquadIdsFromLineup(linked?.lineup)));
            setPrepCourtIds((linked?.lineup?.players ?? []).map((id) => String(id).trim()).filter(Boolean).slice(0, 5));
            setPrepBallStart(linked?.lineup?.ballPossessionStart === 'opponent' ? 'opponent' : 'us');
            beginPrepSession(linked?.lineup);
            setShowRealtimePrepForSavedMatch(false);
            setCollectionType('realtime');
            setPreparationMatchType('normal');
            setPreparationExtraTimeMinutes(5);
            setViewMode('analysis');
        }
    };

    useEffect(() => {
        const pending = peekOpenPrep();
        if (!pending) return;
        if (pending.matchId) {
            if (!matches?.length) return;
            const found = matches.find((match) => String(match.id) === pending.matchId);
            if (!found) return;
            consumeOpenPrep();
            handleMatchClick({ ...found, type: 'saved' });
            return;
        }
        if (!pending.agendaMatchId || !championshipMatches?.length) return;
        const found = championshipMatches.find((match) => String(match.id) === pending.agendaMatchId);
        if (!found) return;
        consumeOpenPrep();
        handleMatchClick({ ...found, type: 'scheduled' });
    }, [matches, championshipMatches]);

    const realtimePrepIsOpen = () =>
        (selectedScheduledMatch != null && collectionType === 'realtime' && !showPostMatchSheet) ||
        (selectedScheduledMatch == null && selectedMatch != null && showRealtimePrepForSavedMatch);

    const persistPrepSelection = (ids: string[]): Promise<void> => {
        if (!onSave || !realtimePrepIsOpen()) return Promise.resolve();
        const session = prepSessionRef.current;
        const signature = `${prepSelectionSignature(ids)}#${prepCourtRef.current.join(',')}#${prepBallRef.current ?? ''}`;
        const selectedIds = ids.map((id) => String(id).trim()).filter(Boolean);
        const scheduled = selectedScheduledMatch;
        const saved = selectedMatch;
        const linked = scheduled
            ? findSavedMatchForAgenda(scheduled, matches || [], championshipMatches)
            : saved;
        const linkedId = linked?.id && isPersistedServerMatchId(String(linked.id)) ? String(linked.id) : '';
        const snapshot = {
            session,
            fallbackMatchId: scheduled
                ? (linkedId || draftIdForChampionshipMatch(scheduled.id))
                : String(saved?.id || ''),
            opponent: (scheduled?.opponent || saved?.opponent || ''),
            date: scheduled?.date || saved?.date || '',
            competition: scheduled?.competition || saved?.competition,
            location: scheduled?.location || saved?.location,
            status: linked?.status,
            collectionPhase: linked?.collectionPhase,
            kickoffTime: scheduled?.time || (saved ? readKickoffTime(saved) : ''),
            existingLineup: linked?.lineup,
            agendaId: scheduled?.id || (saved
                ? agendaIdForFixture(saved.date, saved.opponent, readKickoffTime(saved), saved.competition)
                : undefined),
            agendaJogoId: scheduled?.jogoId ? String(scheduled.jogoId) : '',
        };
        const run = prepChainRef.current.then(async () => {
            if (prepSignatureBySessionRef.current.get(session) === signature) return;
            const alreadySaved = prepEverBySessionRef.current.get(session) === true;
            if (!shouldPersistPrepSelection({ selectedCount: selectedIds.length, alreadySaved })) return;
            const remembered = prepSavedIdBySessionRef.current.get(session) || '';
            const matchId = (isPersistedServerMatchId(remembered) ? remembered : '') || snapshot.fallbackMatchId;
            if (!matchId || !snapshot.date) return;
            const previousSignature = prepSignatureBySessionRef.current.get(session);
            prepSignatureBySessionRef.current.set(session, signature);
            try {
                const payload = buildPrepSelectionSave({
                    matchId,
                    opponent: snapshot.opponent,
                    date: snapshot.date,
                    competition: snapshot.competition,
                    location: snapshot.location,
                    status: snapshot.status,
                    collectionPhase: snapshot.collectionPhase,
                    selectedPlayerIds: selectedIds,
                    kickoffTime: snapshot.kickoffTime,
                    courtPlayers: prepCourtRef.current,
                    ballPossessionStart: prepBallRef.current ?? undefined,
                    existingLineup: snapshot.existingLineup,
                });
                const result = await onSave(payload, { source: 'autosave', lineupDraft: true });
                const returnedId = result && typeof result === 'object' && result.id != null
                    ? String(result.id).trim()
                    : '';
                const finalId = isPersistedServerMatchId(returnedId)
                    ? returnedId
                    : (isPersistedServerMatchId(matchId) ? matchId : '');
                if (finalId) prepSavedIdBySessionRef.current.set(session, finalId);
                if (selectedIds.length > 0) prepEverBySessionRef.current.set(session, true);
                if (finalId && snapshot.agendaId && snapshot.agendaId !== finalId && snapshot.agendaJogoId !== finalId) {
                    try {
                        await championshipMatchesApi.update(snapshot.agendaId, { jogoId: finalId });
                    } catch (linkErr) {
                        console.warn('Não foi possível vincular a agenda à seleção da preparação.', linkErr);
                    }
                }
            } catch (err) {
                if (prepSignatureBySessionRef.current.get(session) === signature) {
                    if (previousSignature === undefined) prepSignatureBySessionRef.current.delete(session);
                    else prepSignatureBySessionRef.current.set(session, previousSignature);
                }
                console.warn('Não foi possível gravar a seleção da preparação.', err);
            }
        });
        prepChainRef.current = run.then(() => undefined, () => undefined);
        return run;
    };

    useEffect(() => {
        const current = selectedMatch;
        if (!current || !matchNeedsEventLogFetch(current)) {
            setEventLogLoading(false);
            setEventLogLoadError(null);
            return;
        }
        const id = String(current.id);
        const eventCount = current.postMatchEventCount;
        let cancelled = false;
        setEventLogLoading(true);
        setEventLogLoadError(null);
        loadMatchWithEventLog(id, eventCount)
            .then((full) => {
                if (cancelled) return;
                setEventLogLoading(false);
                if (!full || !Array.isArray(full.postMatchEventLog)) {
                    setEventLogLoadError('Não foi possível carregar os lances desta partida.');
                    return;
                }
                setSelectedMatch((prev) => {
                    if (!prev || String(prev.id) !== id) return prev;
                    if (Array.isArray(prev.postMatchEventLog) && prev.postMatchEventLog.length > 0) return prev;
                    return mergeMatchWithEventLog(prev, full);
                });
            })
            .catch((error) => {
                if (cancelled) return;
                console.warn('Falha ao carregar lances da partida', id, error);
                setEventLogLoading(false);
                setEventLogLoadError('Não foi possível carregar os lances desta partida.');
            });
        return () => {
            cancelled = true;
        };
    }, [selectedMatch, eventLogRetry]);

    useEffect(() => {
        if (!selectedMatch) {
            setTechnicalAnalysis(EMPTY_TECHNICAL_ANALYSIS);
            return;
        }
        const fromMatch = selectedMatch.lineup?.technicalAnalysis;
        setTechnicalAnalysis({
            tactical: fromMatch?.tactical || '',
            technical: fromMatch?.technical || '',
            physical: fromMatch?.physical || '',
            behavioral: fromMatch?.behavioral || '',
            mental: fromMatch?.mental || '',
        });
    }, [selectedMatch]);

    useEffect(() => {
        if (!realtimePrepIsOpen()) return;
        const ids = Array.from(selectedPlayersForMatch);
        const signature = `${prepSelectionSignature(ids)}#${prepCourtIds.join(',')}#${prepBallStart ?? ''}`;
        const session = prepSessionRef.current;
        if (prepSignatureBySessionRef.current.get(session) === signature) return;
        const timer = window.setTimeout(() => {
            void persistPrepSelection(ids);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [selectedPlayersForMatch, prepCourtIds, prepBallStart, selectedScheduledMatch, selectedMatch, collectionType, showPostMatchSheet, showRealtimePrepForSavedMatch, matches, championshipMatches]);

    useEffect(() => {
        setPrepCourtIds((current) => current.filter((id) => selectedPlayersForMatch.has(id)));
    }, [selectedPlayersForMatch]);

    // Função helper para verificar se é partida programada
    const isScheduledMatch = (): boolean => {
        return selectedScheduledMatch !== null;
    };

    const handleBackToCalendar = () => {
        if (realtimePrepIsOpen()) {
            void persistPrepSelection(Array.from(selectedPlayersForMatch));
            prepSessionRef.current += 1;
        }
        setShowRealtimePrepForSavedMatch(false);
        setViewMode('calendar');
        setSelectedMatch(null);
        onAnalysisRouteChange?.(null);
        consumeReturnToGameList();
        setSelectedScheduledMatch(null);
        setSelectedPlayersForMatch(new Set());
        setSavedMatchId(null);
        setIsViewMode(false);
        setIsCreatingNew(false);
        setSelectedPlayerId(null);
        setCurrentMatchId(null);
        setOpponent('');
        setCompetition('');
        setLocation('');
        setScoreTarget('');
        setMatchResult('Sem informação');
        setGoalsConceded([]);
        setGoalsConcededSaved(false);
        setCollectionType(null);
        setShowPostMatchSheet(false);
        setShowScoutingWindow(false);
        setShowMatchTypeModal(false);
        setShowStartScoutConfirmation(false);
        setTechnicalAnalysis(EMPTY_TECHNICAL_ANALYSIS);
        setEntries([{
            id: '1',
            date: getTodayLocalYmd(),
            athleteId: '',
            athleteName: '',
            jerseyNumber: '',
            position: '',
            status: 'Ativo',
            goals: 0,
            goalTimes: [],
            assists: 0,
            passesCorrect: 0,
            passesWrong: 0,
            shotsOn: 0,
            shotsOff: 0,
            tacklesPossession: 0,
            tacklesNoPossession: 0,
            tacklesCounter: 0,
            transitionError: 0,
            card: 'Nenhum',
            rpe: 5,
        }]);
    };

    useEffect(() => {
        const showGameList = () => {
            if (routeAnalysisMatchId || !peekReturnToGameList()) return;
            setShowRealtimePrepForSavedMatch(false);
            setViewMode('calendar');
            setSelectedMatch(null);
            consumeReturnToGameList();
        };
        showGameList();
        const onPageShow = (event: PageTransitionEvent) => {
            if (event.persisted) showGameList();
        };
        window.addEventListener('pageshow', onPageShow);
        return () => window.removeEventListener('pageshow', onPageShow);
    }, [routeAnalysisMatchId]);

    const routeAnalysisRef = useRef<string | null>(routeAnalysisMatchId);
    useEffect(() => {
        const previous = routeAnalysisRef.current;
        routeAnalysisRef.current = routeAnalysisMatchId;
        if (previous && !routeAnalysisMatchId && viewMode === 'analysis') {
            handleBackToCalendar();
        }
    }, [routeAnalysisMatchId, viewMode]);

    const handleSaveTechnicalAnalysis = async () => {
        if (!selectedMatch || !onSave) return;
        try {
            setIsSavingTechnicalAnalysis(true);
            const lineup = selectedMatch.lineup
                ? { ...selectedMatch.lineup, technicalAnalysis: { ...technicalAnalysis } }
                : {
                    players: [],
                    bench: [],
                    ballPossessionStart: 'us' as const,
                    technicalAnalysis: { ...technicalAnalysis },
                };
            const updatedMatch: MatchRecord = {
                ...selectedMatch,
                lineup,
            };
            const saveResult = await onSave(updatedMatch, { source: 'manual' });
            if (saveResult && typeof saveResult === 'object' && 'id' in saveResult) {
                setSelectedMatch(saveResult as MatchRecord);
            } else {
                setSelectedMatch(updatedMatch);
            }
            alert('Análise técnica salva com sucesso.');
        } catch (error) {
            console.error('Erro ao salvar análise técnica:', error);
            if (isTrialExpiredSaveError(error)) {
                setTrialExpiredNotice(true);
            } else if (isEmailNotVerifiedSaveError(error)) {
                notifyEmailNotVerifiedMatchSave();
            } else if (isEmptyUnionEventLogError(error)) {
                alert(EMPTY_UNION_EVENT_LOG_MESSAGE);
            } else {
                alert('Não foi possível salvar a análise técnica.');
            }
        } finally {
            setIsSavingTechnicalAnalysis(false);
        }
    };
    
    // Lesão ativa = sem data de retorno real nem alta (em recuperação)
    const isPlayerInjured = (player: Player): boolean => {
        if (!player.injuryHistory || player.injuryHistory.length === 0) return false;
        return player.injuryHistory.some(injury => !(injury.returnDateActual || injury.endDate));
    };

    // Preparação: fisiologia (PSE/PSR/Sono) e status de suspenso/pendurado por campeonato
    const preparationData = useMemo(() => {
        const champs: Championship[] = [...championships];
        const match = selectedScheduledMatch;
        if (!match || !players.length) {
            return { physiology: {} as Record<string, { psrMatchDay: number | null; pseAfterLastTraining: number | null; sleepMatchDay: number | null; dorMuscularMatchDay: number | null }>, suspendedIds: new Set<string>(), penduradoIds: new Set<string>() };
        }
        const playerIds = players.map(p => p.id);
        const sources = physiologySources ?? { psrJogos: {}, pseTreinos: {}, wellness: {} };
        const physiology = computePlayerPhysiologyForMatch(match.date, playerIds, schedules, championshipMatches, match.id, sources);
        const suspendedIds = new Set<string>();
        const penduradoIds = new Set<string>();
        if (match.competition && championships.length) {
            const champ = championships.find((c: Championship) => c.name === match.competition);
            if (champ?.suspensionRules) {
                const rules = champ.suspensionRules;
                players.forEach((p) => {
                    const status = getPlayerStatus(champ.id, p.id, rules);
                    if (status.suspended) suspendedIds.add(p.id);
                    else if (status.pendurado) penduradoIds.add(p.id);
                });
            }
        }
        return { physiology, suspendedIds, penduradoIds };
    }, [selectedScheduledMatch, players, schedules, championshipMatches, championships, physiologySources]);

    // Mesmo para preparação de partida salva (tempo real)
    const preparationDataSavedMatch = useMemo(() => {
        const champs2: Championship[] = [...championships];
        const match = selectedMatch;
        if (!match || !players.length) {
            return { physiology: {} as Record<string, { psrMatchDay: number | null; pseAfterLastTraining: number | null; sleepMatchDay: number | null; dorMuscularMatchDay: number | null }>, suspendedIds: new Set<string>(), penduradoIds: new Set<string>() };
        }
        const playerIds = players.map(p => p.id);
        const sources = physiologySources ?? { psrJogos: {}, pseTreinos: {}, wellness: {} };
        const physiology = computePlayerPhysiologyForMatch(match.date, playerIds, schedules, championshipMatches, match.id, sources);
        const suspendedIds = new Set<string>();
        const penduradoIds = new Set<string>();
        if (match.competition && championships.length) {
            const champ = championships.find((c: Championship) => c.name === match.competition);
            if (champ?.suspensionRules) {
                const rules = champ.suspensionRules;
                players.forEach((p) => {
                    const status = getPlayerStatus(champ.id, p.id, rules);
                    if (status.suspended) suspendedIds.add(p.id);
                    else if (status.pendurado) penduradoIds.add(p.id);
                });
            }
        }
        return { physiology, suspendedIds, penduradoIds };
    }, [selectedMatch, players, schedules, championshipMatches, championships, physiologySources]);
    
    const isPlayerSuspended = (playerId: string): boolean => {
        const entry = entries.find(e => String(e.athleteId).trim() === String(playerId).trim());
        if (!entry) return false;
        // Suspenso se recebeu vermelho ou 2 amarelos
        return entry.card.includes('Vermelho') || entry.card === 'Amarelo/Amarelo/Vermelho';
    };
    
    const getYellowCardCount = (playerId: string): number => {
        const entry = entries.find(e => String(e.athleteId).trim() === String(playerId).trim());
        if (!entry) return 0;
        if (entry.card === 'Amarelo') return 1;
        if (entry.card === 'Amarelo/Vermelho' || entry.card === 'Amarelo/Amarelo/Vermelho') return 2;
        return 0;
    };

    // Componente helper para botões de estatística
    const StatButton: React.FC<{ label: string; color: string; icon: any; onClick: () => void; onDecrement?: () => void; value: number }> = ({ label, color, icon: Icon, onClick, onDecrement, value }) => (
        <div className="relative">
            <button 
                onClick={onClick}
                className={`${color} border p-4 font-bold uppercase tracking-tight text-xs hover:opacity-90 active:scale-95 transition-all shadow-lg flex flex-col items-center justify-center gap-2 rounded-xl min-h-[100px] w-full`}
            >
                <Icon size={24} strokeWidth={3} />
                <span>{label}</span>
                <span className="text-2xl font-black">{value}</span>
            </button>
            {onDecrement && value > 0 && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onDecrement();
                    }}
                    className="absolute bottom-2 right-2 bg-red-600 hover:bg-red-700 text-white rounded-full p-1.5 shadow-lg z-10 transition-all hover:scale-110 active:scale-95"
                    title="Diminuir"
                >
                    <Minus size={12} strokeWidth={3} />
                </button>
            )}
        </div>
    );

    return (
        <div className="space-y-6 pb-12">
            {trialExpiredNotice && <TrialExpiredNotice />}
            {routeAnalysisMatchId && (
                viewMode !== 'analysis' ||
                !selectedMatch ||
                String(selectedMatch.id) !== String(routeAnalysisMatchId) ||
                eventLogLoading
            ) && (
                <div data-testid="analysis-loading" className="space-y-3 rounded-3xl border border-zinc-900 bg-black p-6" aria-busy="true">
                    <p className="text-sm font-bold text-zinc-200">Carregando a análise desta partida.</p>
                    <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-800" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-800" />
                </div>
            )}
            {viewMode === 'calendar' && !routeAnalysisMatchId && (
                <div className="space-y-6" lang="pt-BR">
                    <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                        <h2 className="text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide mb-6">
                            <Calendar className="text-[#00f0ff]" size={28} /> Calendário de Jogos
                        </h2>
                        <div className="flex flex-col md:flex-row md:items-end gap-4 flex-wrap">
                            <div className="flex flex-col">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Data inicial</label>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    lang="pt-BR"
                                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#00f0ff]"
                                />
                            </div>
                            <div className="flex flex-col">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Data final</label>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    lang="pt-BR"
                                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#00f0ff]"
                                />
                            </div>
                            <button
                                onClick={handleResetToCurrentMonth}
                                className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold uppercase text-xs px-4 py-2 rounded-xl transition-colors"
                            >
                                Mês atual
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredMatches.map((item) => (
                            <div
                                key={item.type === 'saved' ? item.id : `sched-${item.id}`}
                                className="bg-black rounded-2xl border-2 border-zinc-900 p-4 text-left hover:border-[#00f0ff]/50 hover:bg-zinc-950 transition-all shadow-lg relative"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <span
                                        data-testid="collection-status"
                                        data-match-status={getMatchStatus(item, scheduledBaseCounts)}
                                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                                        (() => {
                                            const status = getMatchStatus(item, scheduledBaseCounts);
                                            if (status === 'disponivel') return 'bg-green-500/20 text-green-400 border border-green-500/50';
                                            if (status === 'incompleto') return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50';
                                            if (status === 'finalizado') return 'bg-red-500/20 text-red-400 border border-red-500/50';
                                            return 'bg-zinc-500/20 text-zinc-400 border border-zinc-500/50';
                                        })()
                                    }`}
                                    >
                                        {(() => {
                                            const status = getMatchStatus(item, scheduledBaseCounts);
                                            if (status === 'disponivel') return 'Disponível';
                                            if (status === 'incompleto') return 'Incompleto';
                                            if (status === 'finalizado') return 'Finalizado';
                                            return 'N/A';
                                        })()}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {item.type === 'saved' && onDeleteMatch && item.id && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (window.confirm('Excluir esta partida? Esta ação não pode ser desfeita.')) {
                                                        onDeleteMatch(item.id as string);
                                                    }
                                                }}
                                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-zinc-300 hover:text-red-400 hover:bg-red-500/10 border border-zinc-700 hover:border-red-500/30 transition-colors"
                                                title="Excluir partida"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        )}
                                        {item.type === 'scheduled' && onDeleteChampionshipMatch && item.id && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (
                                                        window.confirm(
                                                            'Excluir esta partida programada da planilha? Esta ação não pode ser desfeita.'
                                                        )
                                                    ) {
                                                        onDeleteChampionshipMatch(item.id as string);
                                                    }
                                                }}
                                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-zinc-300 hover:text-red-400 hover:bg-red-500/10 border border-zinc-700 hover:border-red-500/30 transition-colors"
                                                title="Excluir da planilha"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        )}
                                        <span className="text-zinc-500 text-xs font-bold">{formatDate(item.date)}</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleMatchClick(item)}
                                    data-testid="match-card"
                                    data-match-id={String(item.id)}
                                    data-match-opponent={item.opponent || ''}
                                    data-match-competition={item.competition || ''}
                                    data-match-type={item.type}
                                    className="w-full text-left cursor-pointer"
                                >
                                    <p className="text-white font-bold text-sm truncate">{item.opponent || '-'}</p>
                                    <p className="text-zinc-500 text-xs mt-1 truncate">{item.competition || '-'}</p>
                                    {item.type === 'scheduled' && (item as ChampionshipMatch).time && (
                                        <p className="text-zinc-400 text-xs mt-1 flex items-center gap-1">
                                            <Clock size={12} /> {(item as ChampionshipMatch).time}
                                        </p>
                                    )}
                                    {item.type === 'saved' && (
                                        <div className="mt-2 flex items-center gap-2">
                                            <span className={`text-xs font-bold ${
                                                matchResultTone((item as MatchRecord).status, (item as MatchRecord).result, item as MatchRecord) === 'live' ? 'text-[#00f0ff]'
                                                : matchResultTone((item as MatchRecord).status, (item as MatchRecord).result, item as MatchRecord) === 'win' ? 'text-green-400'
                                                : matchResultTone((item as MatchRecord).status, (item as MatchRecord).result, item as MatchRecord) === 'loss' ? 'text-red-400'
                                                : 'text-yellow-400'
                                            }`}>
                                                {matchResultLabel((item as MatchRecord).status, (item as MatchRecord).result, item as MatchRecord)}
                                            </span>
                                            <span className="text-zinc-500 text-xs">
                                                {(item as MatchRecord).goalsFor} x {(item as MatchRecord).goalsAgainst}
                                            </span>
                                        </div>
                                    )}
                                </button>
                            </div>
                        ))}
                    </div>
                    {filteredMatches.length === 0 && (
                        <div className="text-center py-12 text-zinc-500 bg-black/50 rounded-2xl border border-zinc-900">
                            <Calendar size={48} className="mx-auto mb-3 opacity-50" />
                            <p className="font-bold text-sm">Nenhuma partida neste período</p>
                            <p className="text-xs mt-1">Ajuste as datas ou cadastre um jogo na tabela de campeonato.</p>
                        </div>
                    )}
                </div>
            )}

            {viewMode === 'analysis' && (
                <>
                    {/* Seletor de tipo de coleta — primeira tela para programada ou salva não executada */}
                    {isScheduledMatch() && selectedScheduledMatch && collectionType === null && !showPostMatchSheet && (
                        <CollectionTypeSelector
                            matchContext={{
                                date: selectedScheduledMatch.date,
                                opponent: selectedScheduledMatch.opponent || '',
                                competition: selectedScheduledMatch.competition,
                            }}
                            onSelect={(type: CollectionType) => setCollectionType(type)}
                            onBack={handleBackToCalendar}
                        />
                    )}
                    {!isScheduledMatch() && selectedMatch && isMatchNotExecuted(selectedMatch) && !showPostMatchSheet && !showRealtimePrepForSavedMatch && (
                        <CollectionTypeSelector
                            matchContext={{
                                date: selectedMatch.date,
                                opponent: selectedMatch.opponent || '',
                                competition: selectedMatch.competition,
                            }}
                            onSelect={(type: CollectionType) => {
                                if (type === 'realtime') {
                                    setShowRealtimePrepForSavedMatch(true);
                                    return;
                                }
                                setShowPostMatchSheet(true);
                            }}
                            onBack={handleBackToCalendar}
                        />
                    )}

                    {/* Preparação tempo real — partida salva (não executada): seleção de atletas antes de abrir a nova aba */}
                    {!isScheduledMatch() && selectedMatch && canStartScoutAgain(selectedMatch) && isMatchNotExecuted(selectedMatch) && showRealtimePrepForSavedMatch && (
                        <div className="space-y-6 animate-fade-in pb-12">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
                                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
                                    <Target className="text-[#00f0ff]" size={28} /> Preparação da Partida — Tempo Real
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => {
                                        void persistPrepSelection(Array.from(selectedPlayersForMatch));
                                        setShowRealtimePrepForSavedMatch(false);
                                    }}
                                    className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors"
                                >
                                    <ArrowLeft size={16} /> Voltar
                                </button>
                            </div>

                            <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                                <h3 className="text-white font-bold uppercase text-sm mb-4 flex items-center gap-2">
                                    <Calendar className="text-[#00f0ff]" size={16} /> Informações da Partida
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Data</span>
                                        <p className="text-white font-bold text-sm">{formatDate(selectedMatch.date)}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Adversário</span>
                                        <p className="text-white font-bold text-sm">{selectedMatch.opponent || '-'}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Competição</span>
                                        <p className="text-white font-bold text-sm">{selectedMatch.competition || '-'}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Tipo de Partida</span>
                                        <p className="text-white font-bold text-sm">
                                            {selectedMatchType === 'normal' && 'Partida Normal'}
                                            {selectedMatchType === 'extraTime' && `Com Acréscimo (${selectedExtraTimeMinutes ?? 5} min)`}
                                            {selectedMatchType === 'penalties' && 'Direto para Pênaltis'}
                                            {selectedMatchType === 'extraTimePenalties' && `Acréscimo + Pênaltis (${selectedExtraTimeMinutes ?? 5} min)`}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-zinc-950/80 rounded-3xl border border-zinc-800 p-6 shadow-lg">
                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                    <h3 className="text-white font-bold uppercase text-sm flex items-center gap-2">
                                        <Users className="text-[#00f0ff]" size={16} /> Relacionados
                                    </h3>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('todos')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'todos' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Todos</button>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('goleiros')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'goleiros' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Goleiros</button>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('linha')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'linha' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Atletas de linha</button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedPlayersForMatch(
                                                selectAllAvailablePrepAthletes(players || [], selectedPlayersForMatch, {
                                                    suspendedIds: preparationDataSavedMatch.suspendedIds,
                                                    isInjured: isPlayerInjured,
                                                })
                                            );
                                        }}
                                        data-testid="prep-select-all"
                                        className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold uppercase bg-zinc-700 text-[#00f0ff] hover:bg-zinc-600 transition-colors"
                                    >
                                        Selecionar todos
                                    </button>
                                </div>
                                <p className="text-zinc-400 text-xs mb-3">Borda vermelha: suspenso. Ambulância: lesionado. Alerta amarelo: pendurado. Toque no atleta para escolher.</p>
                                <div className="max-h-[24rem] overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {prepAthletesVisible(players || []).map((player) => {
                                        const id = String(player.id).trim();
                                        const isSelected = selectedPlayersForMatch.has(id);
                                        const injured = isPlayerInjured(player);
                                        const suspended = preparationDataSavedMatch.suspendedIds.has(player.id);
                                        const pendurado = preparationDataSavedMatch.penduradoIds.has(player.id);
                                        const unavailable = injured || suspended;
                                        const ph = preparationDataSavedMatch.physiology[id] ?? emptyPhysiology;
                                        const indiceFisico = (ph.dorMuscularMatchDay != null && ph.pseAfterLastTraining != null && ph.psrMatchDay != null && ph.sleepMatchDay != null)
                                            ? calcularIndiceFisico(ph.dorMuscularMatchDay, ph.pseAfterLastTraining, ph.psrMatchDay, ph.sleepMatchDay)
                                            : null;
                                        const baseBorderClass = suspended ? 'border-red-500' : injured ? 'border-orange-500' : pendurado ? 'border-amber-500' : 'border-zinc-700 hover:border-[#00f0ff]/50';
                                        const borderClass = isSelected ? 'border border-emerald-400' : `border ${baseBorderClass}`;
                                        const rosterLabel = athleteRosterLabel(player);
                                        return (
                                            <label key={player.id} data-testid={`prep-athlete-${id}`} data-player-name={rosterLabel.label} data-player-jersey={String(player.jerseyNumber ?? '')} className={`flex flex-row items-stretch gap-1.5 p-1.5 rounded-lg border transition-colors bg-zinc-900/90 min-w-[200px] ${unavailable ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'} ${borderClass}`}>
                                                <input type="checkbox" checked={isSelected} disabled={unavailable} onChange={(e) => { if (unavailable) return; const newSet = new Set(selectedPlayersForMatch); if (e.target.checked) newSet.add(id); else newSet.delete(id); setSelectedPlayersForMatch(newSet); }} className="sr-only" />
                                                <div className="flex-shrink-0 flex items-center">
                                                    {player.photoUrl ? <img src={player.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover border border-zinc-700" aria-hidden /> : <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[#00f0ff] font-bold text-[10px]">{player.jerseyNumber}</div>}
                                                </div>
                                                <div className="flex-1 min-w-0 flex flex-col items-center justify-center py-0.5">
                                                    <p className={`font-bold text-[10px] break-words w-full text-center leading-tight ${unavailable ? 'text-zinc-400' : 'text-white'}`} title={rosterLabel.title}>{rosterLabel.label}</p>
                                                    <p className="text-[9px] text-zinc-500 font-medium" title={`Camisa ${player.jerseyNumber}`}>#{player.jerseyNumber}</p>
                                                    {player.position && <p className={`text-[8px] font-medium mt-0.5 ${player.position === 'Goleiro' ? 'text-amber-400' : 'text-zinc-500'}`}>{player.position === 'Goleiro' ? '🥅 Goleiro' : player.position}</p>}
                                                </div>
                                                <div className="flex flex-col items-end justify-between gap-0.5 flex-shrink-0">
                                                    {isFreePlan ? (
                                                        <div className="flex flex-col items-center justify-center gap-0 rounded border border-zinc-600/50 bg-zinc-800/50 px-1 py-0.5">
                                                            <span className="text-[7px] uppercase font-bold text-zinc-400 leading-tight">Índices Físicos</span>
                                                            <Lock className="w-3 h-3 text-zinc-500 shrink-0" strokeWidth={1.5} />
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col gap-0 text-[9px] text-right">
                                                            {renderIndiceFisicoInfo(indiceFisico)}
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-0.5 justify-end mt-0.5">
                                                        {suspended && <span className="p-0.5 rounded bg-red-600/90" title="Suspenso"><Ban size={10} className="text-white" /></span>}
                                                        {injured && <span className="p-0.5 rounded bg-orange-500/90" title="Lesão ativa"><Ambulance size={10} className="text-white" /></span>}
                                                        {pendurado && !suspended && !injured && <span className="p-0.5 rounded bg-amber-500/90" title="Pendurado"><AlertTriangle size={10} className="text-white" /></span>}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                                {prepAthletesVisible(players || []).length === 0 && <p className="text-zinc-500 text-sm text-center py-6">Nenhum jogador nesta categoria</p>}
                            </div>

                            <PrepStartingLineup
                                relatedPlayers={(players || []).filter((player) => selectedPlayersForMatch.has(String(player.id).trim()))}
                                courtIds={prepCourtIds}
                                ballStart={prepBallStart}
                                teamName={teamName}
                                onCourtChange={setPrepCourtIds}
                                onBallStart={setPrepBallStart}
                            />

                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (selectedPlayersForMatch.size === 0) return;
                                        if (!validateFutsalLineupSelection()) return;
                                        const ids = Array.from(selectedPlayersForMatch);
                                        void persistPrepSelection(ids).finally(() => {
                                        const persisted = prepSavedIdBySessionRef.current.get(prepSessionRef.current) || '';
                                        const locationFromChampionship = championshipMatches.find(
                                            (cm) =>
                                                cm.date === selectedMatch.date &&
                                                (cm.opponent || '').trim().toLowerCase() ===
                                                    (selectedMatch.opponent || '').trim().toLowerCase()
                                        )?.location;
                                        const realtimeScoutData = {
                                            matchId: isPersistedServerMatchId(persisted) ? persisted : selectedMatch.id,
                                            agendaMatchId: agendaIdForFixture(
                                                selectedMatch.date,
                                                selectedMatch.opponent,
                                                readKickoffTime(selectedMatch),
                                                selectedMatch.competition
                                            ),
                                            time: readKickoffTime(selectedMatch) || undefined,
                                            scheduledBaseCount: scheduledPeerCount(
                                                selectedMatch.date,
                                                selectedMatch.opponent,
                                                selectedMatch.competition
                                            ),
                                            date: selectedMatch.date,
                                            opponent: selectedMatch.opponent || '',
                                            competition: selectedMatch.competition,
                                            location:
                                                selectedMatch.location?.trim() ||
                                                locationFromChampionship?.trim() ||
                                                undefined,
                                            players: players || [],
                                            teams: teams || [],
                                            matchType: selectedMatchType,
                                            extraTimeMinutes: selectedExtraTimeMinutes ?? 5,
                                            selectedPlayerIds: ids,
                                            lineup: prepBallStart && prepCourtIds.length === 5
                                                ? {
                                                    players: prepCourtIds,
                                                    bench: ids.filter((id) => !prepCourtIds.includes(id)),
                                                    ballPossessionStart: prepBallStart,
                                                    selectedPlayerIds: ids,
                                                }
                                                : undefined,
                                        };
                                        openRealtimeScout(realtimeScoutData);
                                        setShowRealtimePrepForSavedMatch(false);
                                        });
                                    }}
                                    data-testid="prep-start-scout"
                                    disabled={selectedPlayersForMatch.size === 0 || !canStartScoutAgain(selectedMatch)}
                                    className="flex-1 px-6 py-4 bg-[#00f0ff] hover:bg-[#00d9e6] text-black font-black uppercase text-sm rounded-xl transition-colors shadow-[0_0_15px_rgba(0,240,255,0.3)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
                                >
                                    <Target size={20} /> Iniciar Scout da Partida (abre em nova aba)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowPostMatchSheet(true)}
                                    data-testid="prep-fill-after"
                                    className="px-4 py-3 text-xs font-bold uppercase text-zinc-300 underline"
                                >
                                    Preencher depois do jogo
                                </button>
                            </div>
                            {preparationFutsalHint && (
                                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-200 text-sm text-center">
                                    {preparationFutsalHint}
                                </div>
                            )}
                            {selectedPlayersForMatch.size === 0 && (
                                <p className="text-amber-400 text-xs text-center">Selecione pelo menos um atleta para abrir o scout em nova aba.</p>
                            )}
                        </div>
                    )}

                    {/* Interface de Preparação para Partida Programada — tempo real */}
                    {isScheduledMatch() && selectedScheduledMatch && collectionType === 'realtime' && !showPostMatchSheet && (
                        <div className="space-y-6 animate-fade-in pb-12">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
                                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
                                    <Target className="text-[#00f0ff]" size={28} /> Preparação da Partida
                                </h2>
                                <button
                                    type="button"
                                    onClick={handleBackToCalendar}
                                    className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors"
                                >
                                    <ArrowLeft size={16} /> Voltar ao Calendário
                                </button>
                            </div>

                            <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                                <h3 className="text-white font-bold uppercase text-sm mb-4 flex items-center gap-2">
                                    <Calendar className="text-[#00f0ff]" size={16} /> Informações da Partida
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Data</span>
                                        <p className="text-white font-bold text-sm">{formatDate(selectedScheduledMatch.date)}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Adversário</span>
                                        <p className="text-white font-bold text-sm">{selectedScheduledMatch.opponent || '-'}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Competição</span>
                                        <p className="text-white font-bold text-sm">{selectedScheduledMatch.competition || '-'}</p>
                                    </div>
                                    {selectedScheduledMatch.time && (
                                        <div>
                                            <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Horário</span>
                                            <p className="text-white font-bold text-sm">{selectedScheduledMatch.time}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="bg-zinc-950/80 rounded-3xl border border-zinc-800 p-6 shadow-lg">
                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                    <h3 className="text-white font-bold uppercase text-sm flex items-center gap-2">
                                        <Users className="text-[#00f0ff]" size={16} /> Relacionados
                                    </h3>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('todos')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'todos' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Todos</button>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('goleiros')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'goleiros' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Goleiros</button>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('linha')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'linha' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Atletas de linha</button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedPlayersForMatch(
                                                selectAllAvailablePrepAthletes(players, selectedPlayersForMatch, {
                                                    suspendedIds: preparationData.suspendedIds,
                                                    isInjured: isPlayerInjured,
                                                })
                                            );
                                        }}
                                        className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold uppercase bg-zinc-700 text-[#00f0ff] hover:bg-zinc-600 transition-colors"
                                    >
                                        Selecionar todos
                                    </button>
                                </div>
                                <p className="text-zinc-400 text-xs mb-3">Borda vermelha: suspenso. Ambulância: lesionado. Alerta amarelo: pendurado. Toque no atleta para escolher.</p>
                                <div className="max-h-[24rem] overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {prepAthletesVisible(players).map((player) => {
                                        const id = String(player.id).trim();
                                        const isSelected = selectedPlayersForMatch.has(id);
                                        const injured = isPlayerInjured(player);
                                        const suspended = preparationData.suspendedIds.has(player.id);
                                        const pendurado = preparationData.penduradoIds.has(player.id);
                                        const unavailable = injured || suspended;
                                        const ph = preparationData.physiology[id] ?? emptyPhysiology;
                                        const indiceFisico = (ph.dorMuscularMatchDay != null && ph.pseAfterLastTraining != null && ph.psrMatchDay != null && ph.sleepMatchDay != null)
                                            ? calcularIndiceFisico(ph.dorMuscularMatchDay, ph.pseAfterLastTraining, ph.psrMatchDay, ph.sleepMatchDay)
                                            : null;
                                        const baseBorderClass = suspended ? 'border-red-500' : injured ? 'border-orange-500' : pendurado ? 'border-amber-500' : 'border-zinc-700 hover:border-[#00f0ff]/50';
                                        const borderClass = isSelected ? 'border border-emerald-400' : `border ${baseBorderClass}`;
                                        const rosterLabel = athleteRosterLabel(player);
                                        return (
                                            <label key={player.id} data-testid={`prep-athlete-${id}`} data-player-name={rosterLabel.label} data-player-jersey={String(player.jerseyNumber ?? '')} className={`flex flex-row items-stretch gap-1.5 p-1.5 rounded-lg border transition-colors bg-zinc-900/90 min-w-[200px] ${unavailable ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'} ${borderClass}`}>
                                                <input type="checkbox" checked={isSelected} disabled={unavailable} onChange={(e) => { if (unavailable) return; const newSet = new Set(selectedPlayersForMatch); if (e.target.checked) newSet.add(id); else newSet.delete(id); setSelectedPlayersForMatch(newSet); }} className="sr-only" />
                                                <div className="flex-shrink-0 flex items-center">
                                                    {player.photoUrl ? <img src={player.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover border border-zinc-700" aria-hidden /> : <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[#00f0ff] font-bold text-[10px]">{player.jerseyNumber}</div>}
                                                </div>
                                                <div className="flex-1 min-w-0 flex flex-col items-center justify-center py-0.5">
                                                    <p className={`font-bold text-[10px] break-words w-full text-center leading-tight ${unavailable ? 'text-zinc-400' : 'text-white'}`} title={rosterLabel.title}>{rosterLabel.label}</p>
                                                    <p className="text-[9px] text-zinc-500 font-medium" title={`Camisa ${player.jerseyNumber}`}>#{player.jerseyNumber}</p>
                                                    {player.position && <p className={`text-[8px] font-medium mt-0.5 ${player.position === 'Goleiro' ? 'text-amber-400' : 'text-zinc-500'}`}>{player.position === 'Goleiro' ? '🥅 Goleiro' : player.position}</p>}
                                                </div>
                                                <div className="flex flex-col items-end justify-between gap-0.5 flex-shrink-0">
                                                    {isFreePlan ? (
                                                        <div className="flex flex-col items-center justify-center gap-0 rounded border border-zinc-600/50 bg-zinc-800/50 px-1 py-0.5">
                                                            <span className="text-[7px] uppercase font-bold text-zinc-400 leading-tight">Índices Físicos</span>
                                                            <Lock className="w-3 h-3 text-zinc-500 shrink-0" strokeWidth={1.5} />
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col gap-0 text-[9px] text-right">
                                                            {renderIndiceFisicoInfo(indiceFisico)}
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-0.5 justify-end mt-0.5">
                                                        {suspended && <span className="p-0.5 rounded bg-red-600/90" title="Suspenso"><Ban size={10} className="text-white" /></span>}
                                                        {injured && <span className="p-0.5 rounded bg-orange-500/90" title="Lesão ativa"><Ambulance size={10} className="text-white" /></span>}
                                                        {pendurado && !suspended && !injured && <span className="p-0.5 rounded bg-amber-500/90" title="Pendurado"><AlertTriangle size={10} className="text-white" /></span>}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                                {prepAthletesVisible(players).length === 0 && <p className="text-zinc-500 text-sm text-center py-6">Nenhum jogador nesta categoria</p>}
                            </div>

                            <PrepStartingLineup
                                relatedPlayers={players.filter((player) => selectedPlayersForMatch.has(String(player.id).trim()))}
                                courtIds={prepCourtIds}
                                ballStart={prepBallStart}
                                teamName={teamName}
                                onCourtChange={setPrepCourtIds}
                                onBallStart={setPrepBallStart}
                            />

                            <div className="bg-zinc-950/80 rounded-3xl border border-zinc-800 p-6 shadow-lg">
                                <h3 className="text-white font-bold uppercase text-sm mb-3 flex items-center gap-2">
                                    <Clock className="text-[#00f0ff]" size={16} /> Tipo de Partida
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    <label className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-colors cursor-pointer ${preparationMatchType === 'normal' ? 'bg-[#00f0ff]/10 border-[#00f0ff]' : 'bg-zinc-900 border-zinc-700 hover:border-[#00f0ff]/50'}`}>
                                        <input type="radio" name="preparationMatchType" value="normal" checked={preparationMatchType === 'normal'} onChange={() => setPreparationMatchType('normal')} className="w-4 h-4 text-[#00f0ff] border-zinc-600 focus:ring-[#00f0ff] focus:ring-2" />
                                        <div className="min-w-0">
                                            <div className="text-white font-bold text-xs">Normal</div>
                                            <div className="text-zinc-500 text-[10px]">2×20 min</div>
                                        </div>
                                    </label>
                                    <label className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-colors cursor-pointer ${preparationMatchType === 'extraTime' ? 'bg-[#00f0ff]/10 border-[#00f0ff]' : 'bg-zinc-900 border-zinc-700 hover:border-[#00f0ff]/50'}`}>
                                        <input type="radio" name="preparationMatchType" value="extraTime" checked={preparationMatchType === 'extraTime'} onChange={() => setPreparationMatchType('extraTime')} className="w-4 h-4 text-[#00f0ff] border-zinc-600 focus:ring-[#00f0ff] focus:ring-2" />
                                        <div className="min-w-0">
                                            <div className="text-white font-bold text-xs">Acréscimo</div>
                                            <div className="text-zinc-500 text-[10px]">+ tempo extra</div>
                                        </div>
                                    </label>
                                    <label className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-colors cursor-pointer ${preparationMatchType === 'penalties' ? 'bg-[#00f0ff]/10 border-[#00f0ff]' : 'bg-zinc-900 border-zinc-700 hover:border-[#00f0ff]/50'}`}>
                                        <input type="radio" name="preparationMatchType" value="penalties" checked={preparationMatchType === 'penalties'} onChange={() => setPreparationMatchType('penalties')} className="w-4 h-4 text-[#00f0ff] border-zinc-600 focus:ring-[#00f0ff] focus:ring-2" />
                                        <div className="min-w-0">
                                            <div className="text-white font-bold text-xs">Pênaltis</div>
                                            <div className="text-zinc-500 text-[10px]">Direto pênaltis</div>
                                        </div>
                                    </label>
                                    <label className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-colors cursor-pointer ${preparationMatchType === 'extraTimePenalties' ? 'bg-[#00f0ff]/10 border-[#00f0ff]' : 'bg-zinc-900 border-zinc-700 hover:border-[#00f0ff]/50'}`}>
                                        <input type="radio" name="preparationMatchType" value="extraTimePenalties" checked={preparationMatchType === 'extraTimePenalties'} onChange={() => setPreparationMatchType('extraTimePenalties')} className="w-4 h-4 text-[#00f0ff] border-zinc-600 focus:ring-[#00f0ff] focus:ring-2" />
                                        <div className="min-w-0">
                                            <div className="text-white font-bold text-xs">Acr. + Pên.</div>
                                            <div className="text-zinc-500 text-[10px]">Extra + pênaltis</div>
                                        </div>
                                    </label>
                                </div>
                                {(preparationMatchType === 'extraTime' || preparationMatchType === 'extraTimePenalties') && (
                                    <div className="mt-3 flex items-center gap-3">
                                        <label className="text-zinc-400 text-xs font-bold uppercase">Min. acréscimo</label>
                                        <input type="number" min={1} max={30} value={preparationExtraTimeMinutes} onChange={(e) => setPreparationExtraTimeMinutes(Math.max(1, Math.min(30, parseInt(e.target.value) || 5)))} className="w-20 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-white text-sm focus:border-[#00f0ff]" />
                                        <span className="text-zinc-500 text-xs">min</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!validateFutsalLineupSelection()) return;
                                        setShowStartScoutConfirmation(true);
                                    }}
                                    data-testid="prep-open-confirm"
                                    disabled={selectedPlayersForMatch.size === 0}
                                    className={`flex items-center gap-2 font-black uppercase text-sm px-6 py-3 rounded-xl transition-colors shadow-[0_0_15px_rgba(0,240,255,0.3)] ${
                                        selectedPlayersForMatch.size === 0
                                            ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                                            : 'bg-[#00f0ff] hover:bg-[#00d9e6] text-black'
                                    }`}
                                >
                                    <Play size={18} /> Iniciar Scout da Partida
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCollectionType('postmatch')}
                                    data-testid="prep-fill-after-scheduled"
                                    className="px-4 py-3 text-xs font-bold uppercase text-zinc-300 underline"
                                >
                                    Preencher depois do jogo
                                </button>
                                {preparationFutsalHint && (
                                    <div className="w-full max-w-lg rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-200 text-sm text-center">
                                        {preparationFutsalHint}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Pós-jogo: seleção de atletas (só programada) — depois da partida */}
                    {isScheduledMatch() && selectedScheduledMatch && collectionType === 'postmatch' && !showPostMatchSheet && (
                        <div className="space-y-6 animate-fade-in pb-12">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
                                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
                                    <Target className="text-[#00f0ff]" size={28} /> Depois da Partida — Selecionar Atletas
                                </h2>
                                <button
                                    type="button"
                                    onClick={handleBackToCalendar}
                                    className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors"
                                >
                                    <ArrowLeft size={16} /> Voltar ao Calendário
                                </button>
                            </div>

                            <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                                <h3 className="text-white font-bold uppercase text-sm mb-4 flex items-center gap-2">
                                    <Calendar className="text-[#00f0ff]" size={16} /> Partida
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Data</span>
                                        <p className="text-white font-bold text-sm">{formatDate(selectedScheduledMatch.date)}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Adversário</span>
                                        <p className="text-white font-bold text-sm">{selectedScheduledMatch.opponent || '-'}</p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Competição</span>
                                        <p className="text-white font-bold text-sm">{selectedScheduledMatch.competition || '-'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-zinc-950/80 rounded-3xl border border-zinc-800 p-6 shadow-lg">
                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                    <h3 className="text-white font-bold uppercase text-sm flex items-center gap-2">
                                        <Users className="text-[#00f0ff]" size={16} /> Selecionar Atletas
                                    </h3>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('todos')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'todos' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Todos</button>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('goleiros')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'goleiros' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Goleiros</button>
                                    <button type="button" onClick={() => selectPrepAthleteFilter('linha')} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${preparationAthleteFilter === 'linha' ? 'bg-[#00f0ff] text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}>Atletas de linha</button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedPlayersForMatch(
                                                selectAllAvailablePrepAthletes(players, selectedPlayersForMatch, {
                                                    suspendedIds: preparationData.suspendedIds,
                                                    isInjured: isPlayerInjured,
                                                })
                                            );
                                        }}
                                        className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold uppercase bg-zinc-700 text-[#00f0ff] hover:bg-zinc-600 transition-colors"
                                    >
                                        Selecionar todos
                                    </button>
                                </div>
                                <p className="text-zinc-400 text-xs mb-3">Borda vermelha: suspenso. Ambulância: lesionado. Alerta amarelo: pendurado. Toque no atleta para escolher.</p>
                                <div className="max-h-[24rem] overflow-y-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {prepAthletesVisible(players).map((player) => {
                                        const id = String(player.id).trim();
                                        const isSelected = selectedPlayersForMatch.has(id);
                                        const injured = isPlayerInjured(player);
                                        const suspended = preparationData.suspendedIds.has(player.id);
                                        const pendurado = preparationData.penduradoIds.has(player.id);
                                        const unavailable = injured || suspended;
                                        const ph = preparationData.physiology[id] ?? emptyPhysiology;
                                        const indiceFisico = (ph.dorMuscularMatchDay != null && ph.pseAfterLastTraining != null && ph.psrMatchDay != null && ph.sleepMatchDay != null)
                                            ? calcularIndiceFisico(ph.dorMuscularMatchDay, ph.pseAfterLastTraining, ph.psrMatchDay, ph.sleepMatchDay)
                                            : null;
                                        const baseBorderClass = suspended ? 'border-red-500' : injured ? 'border-orange-500' : pendurado ? 'border-amber-500' : 'border-zinc-700 hover:border-[#00f0ff]/50';
                                        const borderClass = isSelected ? 'border border-emerald-400' : `border ${baseBorderClass}`;
                                        const rosterLabel = athleteRosterLabel(player);
                                        return (
                                            <label key={player.id} data-testid={`prep-athlete-${id}`} data-player-name={rosterLabel.label} data-player-jersey={String(player.jerseyNumber ?? '')} className={`flex flex-row items-stretch gap-1.5 p-1.5 rounded-lg border transition-colors bg-zinc-900/90 min-w-[200px] ${unavailable ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'} ${borderClass}`}>
                                                <input type="checkbox" checked={isSelected} disabled={unavailable} onChange={(e) => { if (unavailable) return; const newSet = new Set(selectedPlayersForMatch); if (e.target.checked) newSet.add(id); else newSet.delete(id); setSelectedPlayersForMatch(newSet); }} className="sr-only" />
                                                <div className="flex-shrink-0 flex items-center">
                                                    {player.photoUrl ? <img src={player.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover border border-zinc-700" aria-hidden /> : <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[#00f0ff] font-bold text-[10px]">{player.jerseyNumber}</div>}
                                                </div>
                                                <div className="flex-1 min-w-0 flex flex-col items-center justify-center py-0.5 text-center">
                                                    <div className="flex items-center justify-center gap-1.5 min-w-0">
                                                        <p className={`font-bold text-sm break-words ${unavailable ? 'text-zinc-400' : 'text-white'}`} title={rosterLabel.title}>{rosterLabel.label}</p>
                                                        <span className="text-[10px] text-zinc-500 font-medium shrink-0" title={`Camisa ${player.jerseyNumber}`}>#{player.jerseyNumber}</span>
                                                    </div>
                                                    {player.position && (
                                                        <p className={`text-[8px] font-medium mt-0.5 uppercase tracking-wide ${player.position === 'Goleiro' ? 'text-amber-400' : 'text-[#10b981]'}`}>
                                                            {player.position === 'Goleiro' ? '🥅 Goleiro' : player.position}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="flex flex-col items-end justify-between gap-0.5 flex-shrink-0">
                                                    {isFreePlan ? (
                                                        <div className="flex flex-col items-center justify-center gap-0 rounded border border-zinc-600/50 bg-zinc-800/50 px-1 py-0.5">
                                                            <span className="text-[7px] uppercase font-bold text-zinc-400 leading-tight">Índices Físicos</span>
                                                            <Lock className="w-3 h-3 text-zinc-500 shrink-0" strokeWidth={1.5} />
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col gap-0 text-[9px] text-right">
                                                            {renderIndiceFisicoInfo(indiceFisico)}
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-0.5 justify-end mt-0.5">
                                                        {suspended && <span className="p-0.5 rounded bg-red-600/90" title="Suspenso"><Ban size={10} className="text-white" /></span>}
                                                        {injured && <span className="p-0.5 rounded bg-orange-500/90" title="Lesão ativa"><Ambulance size={10} className="text-white" /></span>}
                                                        {pendurado && !suspended && !injured && <span className="p-0.5 rounded bg-amber-500/90" title="Pendurado"><AlertTriangle size={10} className="text-white" /></span>}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                                {prepAthletesVisible(players).length === 0 && <p className="text-zinc-500 text-sm text-center py-6">Nenhum jogador nesta categoria</p>}
                            </div>

                            <div className="flex flex-col items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!validateFutsalLineupSelection()) return;
                                        setShowPostMatchSheet(true);
                                    }}
                                    data-testid="postmatch-continue"
                                    disabled={selectedPlayersForMatch.size === 0}
                                    className={`flex items-center gap-2 font-black uppercase text-sm px-6 py-3 rounded-xl transition-colors ${
                                        selectedPlayersForMatch.size === 0
                                            ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                                            : 'bg-[#00f0ff] hover:bg-[#00d9e6] text-black shadow-[0_0_15px_rgba(0,240,255,0.3)]'
                                    }`}
                                >
                                    Continuar para coleta de dados
                                </button>
                                {preparationFutsalHint && (
                                    <div className="w-full max-w-lg rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-200 text-sm text-center">
                                        {preparationFutsalHint}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Pós-jogo: MatchScoutingWindow em popup (estilo tempo real, tempo manual) */}
                    {showPostMatchSheet && (isScheduledMatch() ? selectedScheduledMatch : selectedMatch) && (() => {
                        const postmatchMatch: MatchRecord = isScheduledMatch() && selectedScheduledMatch
                            ? {
                                  id: draftIdForChampionshipMatch(selectedScheduledMatch.id),
                                  opponent: selectedScheduledMatch.opponent || '',
                                  date: selectedScheduledMatch.date,
                                  result: 'E',
                                  goalsFor: 0,
                                  goalsAgainst: 0,
                                  competition: selectedScheduledMatch.competition,
                                  location: selectedScheduledMatch.location || location.trim() || undefined,
                                  playerStats: {},
                                  teamStats: { goals: 0, assists: 0, passesCorrect: 0, passesWrong: 0, shotsOnTarget: 0, shotsOffTarget: 0, tacklesWithBall: 0, tacklesWithoutBall: 0, tacklesCounterAttack: 0, transitionErrors: 0 },
                              }
                            : { ...selectedMatch!, playerStats: selectedMatch!.playerStats || {}, teamStats: selectedMatch!.teamStats || { goals: 0, assists: 0, passesCorrect: 0, passesWrong: 0, shotsOnTarget: 0, shotsOffTarget: 0, tacklesWithBall: 0, tacklesWithoutBall: 0, tacklesCounterAttack: 0, transitionErrors: 0 } };
                        const postmatchPlayers = isScheduledMatch()
                            ? players.filter((p) => selectedPlayersForMatch.has(String(p.id).trim()))
                            : (() => {
                                  const m = selectedMatch!;
                                  const saved = m.lineup?.selectedPlayerIds?.map((id) => String(id).trim()).filter(Boolean);
                                  if (saved?.length) {
                                      return players.filter((p) => saved.includes(String(p.id).trim()));
                                  }
                                  const fromStats = Object.keys(m.playerStats || {}).map((id) => id.trim());
                                  const fromLog = collectPlayerIdsFromPostMatchLog(m.postMatchEventLog);
                                  const merged = [...new Set([...fromStats, ...fromLog])];
                                  return merged.length > 0
                                      ? players.filter((p) => merged.includes(String(p.id).trim()))
                                      : players;
                              })();
                        const isEditingExisting = !isScheduledMatch() && selectedMatch && !isMatchNotExecuted(selectedMatch);
                        return (
                            <MatchScoutingWindow
                                isOpen={true}
                                onClose={() => {
                                    setShowPostMatchSheet(false);
                                    if (!isEditingExisting) handleBackToCalendar();
                                }}
                                match={postmatchMatch}
                                players={postmatchPlayers}
                                teams={teams || []}
                                matchType={selectedMatchType}
                                extraTimeMinutes={selectedExtraTimeMinutes}
                                selectedPlayerIds={postmatchPlayers.map((p) => String(p.id).trim())}
                                mode="postmatch"
                                onSave={async (saved, options) => {
                                    const result = await onSave?.(saved, options);
                                    if (result?.id) {
                                        setSelectedMatch((prev) =>
                                            prev ? { ...prev, ...result, id: result.id } : result
                                        );
                                    }
                                    if (options?.source === 'autosave') return result;
                                    if (!result?.id) return result;
                                    if (options?.saveAsIncomplete) {
                                        handleBackToCalendar();
                                        return result;
                                    }
                                    // Finalizar: fecha sheet e mantém análise da partida
                                    setShowPostMatchSheet(false);
                                    return result;
                                }}
                                onCollectionFinalized={(matchId) => {
                                    setShowPostMatchSheet(false);
                                    setIsCreatingNew(false);
                                    // selectedMatch já atualizado no onSave — garante foco na análise
                                    if (matchId) {
                                        setSelectedMatch((prev) =>
                                            prev && String(prev.id) === String(matchId)
                                                ? { ...prev, status: 'encerrado' }
                                                : prev
                                        );
                                    }
                                }}
                                recordedByUser={undefined}
                                takeFullWidth={false}
                                sidebarRetracted={true}
                            />
                        );
                    })()}

                    {/* Interface de Análise para Partida Salva (apenas executadas) */}
                    {!isScheduledMatch() && selectedMatch && !isMatchNotExecuted(selectedMatch) && !showPostMatchSheet && !(
                        routeAnalysisMatchId && (
                            String(selectedMatch.id) !== String(routeAnalysisMatchId) ||
                            eventLogLoading
                        )
                    ) && (
                        <div className="space-y-6 pb-12">
                            <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg" data-testid="post-match-decided">
                                <h3 className="text-white font-bold uppercase text-sm mb-3">Quem fez os gols</h3>
                                {(() => {
                                    const names: Record<string, string> = {};
                                    players.forEach((player) => {
                                        names[String(player.id).trim()] = (player.name || '').trim() || athleteRosterLabel(player).label;
                                    });
                                    const goalsPending = ourGoalsStillPending(selectedMatch, eventLogLoading);
                                    if (goalsPending) {
                                        return (
                                            <div data-testid="post-match-goals-skeleton" className="space-y-2" aria-busy="true" aria-label="Carregando os gols">
                                                <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-800" />
                                                <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-800" />
                                            </div>
                                        );
                                    }
                                    const goals = selectedMatch.postMatchEventLog.filter((event) => event.action === 'goal' && event.subtipo !== 'Contra' && event.subtipo !== 'Sofrido');
                                    if (goals.length === 0) {
                                        return <p className="text-zinc-400 text-sm">Nenhum gol nosso nesta partida.</p>;
                                    }
                                    return (
                                        <ul className="space-y-1">
                                            {goals.map((event, index) => (
                                                <li key={postMatchEventKeys(goals)[index]} className="text-sm text-white font-bold">
                                                    {names[String(event.playerId || '').trim()] || event.playerName || '—'} · {event.period} {event.time}
                                                </li>
                                            ))}
                                        </ul>
                                    );
                                })()}
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        data-testid="post-match-share"
                                        onClick={() => {
                                            const text = `${selectedMatch.opponent}: ${selectedMatch.goalsFor} x ${selectedMatch.goalsAgainst}`;
                                            if (navigator.share) {
                                                void navigator.share({ title: 'Scout 21', text });
                                            } else {
                                                void navigator.clipboard?.writeText(text);
                                            }
                                        }}
                                        className="px-4 py-2 rounded-xl bg-zinc-800 text-white text-xs font-bold uppercase"
                                    >
                                        Compartilhar
                                    </button>
                                    <button
                                        type="button"
                                        data-testid="post-match-pdf"
                                        onClick={() => {
                                            void import('jspdf').then(({ jsPDF }) => {
                                                const doc = new jsPDF();
                                                doc.setFontSize(16);
                                                doc.text('Scout 21 — pós-jogo', 14, 20);
                                                doc.setFontSize(12);
                                                doc.text(`${selectedMatch.opponent}`, 14, 32);
                                                doc.text(`Placar: ${selectedMatch.goalsFor} x ${selectedMatch.goalsAgainst}`, 14, 40);
                                                doc.text(`Data: ${formatDate(selectedMatch.date)}`, 14, 48);
                                                doc.save(`scout21-${selectedMatch.opponent || 'jogo'}.pdf`);
                                            });
                                        }}
                                        className="px-4 py-2 rounded-xl bg-[#00f0ff] text-black text-xs font-bold uppercase"
                                    >
                                        PDF
                                    </button>
                                </div>
                            </div>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
                                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
                                    <Target className="text-[#00f0ff]" size={28} /> Análise da Partida
                                </h2>
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const m = selectedMatch!;
                                            const logStillMissing = matchNeedsEventLogFetch(m);
                                            const fromLineup = m.lineup?.selectedPlayerIds?.map((id) => String(id).trim()).filter(Boolean);
                                            const fromStats = Object.keys(m.playerStats || {}).map((id) => id.trim());
                                            const fromLog = collectPlayerIdsFromPostMatchLog(m.postMatchEventLog);
                                            const ids =
                                                fromLineup?.length
                                                    ? fromLineup
                                                    : [...new Set([...fromStats, ...fromLog])];
                                            setSelectedPlayersForMatch(new Set(ids));
                                            if (m.status === 'em_andamento' && ids.length > 0) {
                                                openRealtimeScout({
                                                    matchId: m.id,
                                                    agendaMatchId: agendaIdForFixture(
                                                        m.date,
                                                        m.opponent,
                                                        readKickoffTime(m),
                                                        m.competition
                                                    ),
                                                    time: readKickoffTime(m) || undefined,
                                                    scheduledBaseCount: scheduledPeerCount(m.date, m.opponent, m.competition),
                                                    date: m.date,
                                                    opponent: m.opponent || '',
                                                    competition: m.competition,
                                                    location:
                                                        m.location?.trim() ||
                                                        championshipMatches.find(
                                                            (cm) =>
                                                                cm.date === m.date &&
                                                                (cm.opponent || '').trim().toLowerCase() ===
                                                                    (m.opponent || '').trim().toLowerCase()
                                                        )?.location?.trim() ||
                                                        undefined,
                                                    players: players || [],
                                                    teams: teams || [],
                                                    matchType: selectedMatchType,
                                                    extraTimeMinutes: selectedExtraTimeMinutes ?? 5,
                                                    selectedPlayerIds: ids,
                                                });
                                                return;
                                            }
                                            if (logStillMissing) return;
                                            setShowPostMatchSheet(true);
                                        }}
                                        data-testid="reopen-match"
                                        disabled={selectedMatch.status !== 'em_andamento' && (matchNeedsEventLogFetch(selectedMatch) || eventLogLoading)}
                                        className={`flex items-center gap-2 font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors ${
                                            selectedMatch.status !== 'em_andamento' && (matchNeedsEventLogFetch(selectedMatch) || eventLogLoading)
                                                ? 'bg-zinc-800 border border-zinc-700 text-zinc-500 cursor-not-allowed'
                                                : 'bg-[#00f0ff]/10 hover:bg-[#00f0ff]/20 border border-[#00f0ff]/50 text-[#00f0ff]'
                                        }`}
                                    >
                                        <Edit2 size={16} /> {selectedMatch.status === 'em_andamento' ? 'Retomar Coleta' : eventLogLoading ? 'Carregando lances' : 'Editar Dados'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleBackToCalendar}
                                        className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors"
                                    >
                                        <ArrowLeft size={16} /> Voltar ao Calendário
                                    </button>
                                </div>
                            </div>
                    {(eventLogLoading || eventLogLoadError || ourGoalsStillPending(selectedMatch, eventLogLoading)) && (
                        <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-300 flex items-center justify-between gap-3">
                            <span>{eventLogLoadError ?? 'Carregando lances desta partida.'}</span>
                            {eventLogLoadError && (
                                <button
                                    type="button"
                                    onClick={() => setEventLogRetry((value) => value + 1)}
                                    className="text-[#00f0ff] font-bold uppercase text-xs"
                                >
                                    Tentar de novo
                                </button>
                            )}
                        </div>
                    )}

                    {/* Resultado do Jogo (baseado no card) */}
                    <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <div>
                                <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Data</span>
                                <p className="text-white font-bold text-sm">{formatDate(selectedMatch.date)}</p>
                            </div>
                            <div>
                                <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Adversário</span>
                                <p className="text-white font-bold text-sm">{selectedMatch.opponent}</p>
                            </div>
                            <div>
                                <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Competição</span>
                                <p className="text-white font-bold text-sm">{selectedMatch.competition || '-'}</p>
                            </div>
                            <div>
                                <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Resultado</span>
                                <p className={`font-bold text-sm ${
                                    matchResultTone(selectedMatch.status, selectedMatch.result, selectedMatch) === 'live' ? 'text-[#00f0ff]'
                                    : matchResultTone(selectedMatch.status, selectedMatch.result, selectedMatch) === 'win' ? 'text-green-400'
                                    : matchResultTone(selectedMatch.status, selectedMatch.result, selectedMatch) === 'loss' ? 'text-red-400'
                                    : 'text-yellow-400'
                                }`} data-testid="match-result-label">
                                    {matchResultLabel(selectedMatch.status, selectedMatch.result, selectedMatch)}
                                </p>
                            </div>
                        </div>
                        
                        {/* Placar destacado */}
                        <div className="mt-6 text-center">
                            <div className="flex items-center justify-center gap-6">
                                <div>
                                    <p className="text-zinc-400 text-xs font-bold uppercase mb-1">Nossa Equipe</p>
                                    <p className="text-[#00f0ff] text-5xl font-black">{selectedMatch.goalsFor}</p>
                                </div>
                                <div className="text-zinc-600 text-3xl font-black">x</div>
                                <div>
                                    <p className="text-zinc-400 text-xs font-bold uppercase mb-1">Adversário</p>
                                    <p className="text-red-400 text-5xl font-black">{selectedMatch.goalsAgainst}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <ShotHeatMap
                        events={selectedMatch.postMatchEventLog}
                        pending={matchNeedsEventLogFetch(selectedMatch) || eventLogLoading}
                    />

                    {/* Informações Básicas */}
                    <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                        <h3 className="text-white font-bold uppercase text-sm mb-4 flex items-center gap-2">
                            <Clock className="text-[#00f0ff]" size={16} /> Informações do Jogo
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <div>
                                <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Local</span>
                                <p className="text-white text-sm font-bold">
                                  {selectedMatch.location ||
                                    championshipMatches.find(
                                      (cm) =>
                                        cm.date === selectedMatch.date &&
                                        (cm.opponent || '').trim().toLowerCase() ===
                                          (selectedMatch.opponent || '').trim().toLowerCase()
                                    )?.location ||
                                    '—'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {isMatchFinalizedForScout(selectedMatch) && (
                        <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                            <div className="flex items-center justify-between gap-3 mb-4">
                                <h3 className="text-white font-bold uppercase text-sm flex items-center gap-2">
                                    <BookOpen className="text-[#00f0ff]" size={16} /> Análise Técnica
                                </h3>
                                <button
                                    type="button"
                                    onClick={handleSaveTechnicalAnalysis}
                                    disabled={isSavingTechnicalAnalysis}
                                    className={`flex items-center gap-2 font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors ${
                                        isSavingTechnicalAnalysis
                                            ? 'bg-zinc-800 border border-zinc-700 text-zinc-500 cursor-not-allowed'
                                            : 'bg-[#00f0ff]/10 hover:bg-[#00f0ff]/20 border border-[#00f0ff]/50 text-[#00f0ff]'
                                    }`}
                                >
                                    <Save size={14} />
                                    {isSavingTechnicalAnalysis ? 'Salvando...' : 'Salvar análise'}
                                </button>
                            </div>
                            <p className="text-zinc-400 text-xs mb-4">
                                Campo livre para parecer pós-jogo da comissão técnica. Preencha e salve para aparecer no Scout Coletivo.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[
                                    { key: 'tactical', label: 'Sessão tática' },
                                    { key: 'technical', label: 'Sessão técnica' },
                                    { key: 'physical', label: 'Sessão física' },
                                    { key: 'behavioral', label: 'Sessão comportamental' },
                                    { key: 'mental', label: 'Sessão mental' },
                                ].map((section) => (
                                    <div key={section.key} className={section.key === 'mental' ? 'md:col-span-2' : ''}>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">{section.label}</label>
                                        <textarea
                                            value={technicalAnalysis[section.key as keyof TechnicalAnalysis]}
                                            onChange={(e) =>
                                                setTechnicalAnalysis((prev) => ({
                                                    ...prev,
                                                    [section.key]: e.target.value,
                                                }))
                                            }
                                            rows={section.key === 'mental' ? 5 : 4}
                                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-sm outline-none focus:border-[#00f0ff] resize-y"
                                            placeholder={`Digite observações da ${section.label.toLowerCase()}...`}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Estatísticas Resumidas da Equipe */}
                    <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg">
                        <h3 className="text-white font-bold uppercase text-sm mb-4 flex items-center gap-2">
                            <Activity className="text-[#00f0ff]" size={16} /> Estatísticas da Equipe
                        </h3>
                        {selectedMatch.teamStats && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Gols</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.goals}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Assistências</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.assists}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Passes Corretos</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.passesCorrect}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Passes Errados</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.passesWrong}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Chutes no Gol</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.shotsOnTarget}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Chutes Fora</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.shotsOffTarget}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800" data-testid="stat-woodwork">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Trave</span>
                                    <p className="text-white text-2xl font-black">
                                      {matchNeedsEventLogFetch(selectedMatch) || eventLogLoading
                                        ? '—'
                                        : countWoodworkShots(selectedMatch.postMatchEventLog || [])}
                                    </p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Desarmes com a bola</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.tacklesWithBall}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Desarmes sem a bola</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.tacklesWithoutBall}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Desarmes no contra-ataque</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.tacklesCounterAttack}</p>
                                </div>
                                <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Erros Transição</span>
                                    <p className="text-white text-2xl font-black">{selectedMatch.teamStats.transitionErrors}</p>
                                </div>
                                {(() => {
                                  if (matchNeedsEventLogFetch(selectedMatch) || eventLogLoading) {
                                    return (
                                      <div className="col-span-2 md:col-span-4 bg-zinc-950 rounded-xl p-4 border border-zinc-800">
                                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">Lances marcados</span>
                                        <p className="text-zinc-400 text-sm font-bold">Carregando lances antes de contar a fita.</p>
                                      </div>
                                    );
                                  }
                                  const log = selectedMatch.postMatchEventLog || [];
                                  const count = (pred: (e: (typeof log)[number]) => boolean) =>
                                    log.filter(pred).length;
                                  const tapeStats: { label: string; value: number }[] = [
                                    { label: 'Faltas marcadas', value: count((e) => e.action === 'falta') },
                                    { label: 'Cartões', value: count((e) => e.action === 'card') },
                                    { label: 'Escanteios', value: count((e) => e.action === 'corner') },
                                    { label: 'Laterais', value: count((e) => e.action === 'lateral') },
                                    { label: 'Bloqueios', value: count((e) => e.action === 'block') },
                                    { label: 'Defesas', value: count((e) => e.action === 'save') },
                                    { label: 'Pênaltis', value: count((e) => e.action === 'penalty') },
                                    { label: 'Tiros livres', value: count((e) => e.action === 'freeKick') },
                                    {
                                      label: 'Finalizações',
                                      value: count((e) => isOurFinalization(e)),
                                    },
                                  ];
                                  return tapeStats.map((s) => (
                                    <div
                                      key={s.label}
                                      className="bg-zinc-950 rounded-xl p-4 border border-zinc-800"
                                      data-testid={`tape-stat-${s.label}`}
                                    >
                                      <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-2">
                                        {s.label}
                                      </span>
                                      <p className="text-white text-2xl font-black">{s.value}</p>
                                    </div>
                                  ));
                                })()}
                            </div>
                        )}
                        {selectedMatch.teamStats && (
                          <div className="mt-6" data-testid="post-match-event-list">
                            <h4 className="text-white font-bold uppercase text-xs mb-3">Lances da partida</h4>
                            {(() => {
                              const pending = (selectedMatch.postMatchEventLog || []).find((event) => {
                                const conceded = event.isOpponentGoal === true || event.subtipo === 'Sofrido' || event.subtipo === 'Contra';
                                return conceded && !readShotOriginZone(event.shotOriginZone);
                              });
                              if (!pending || !concededZoneOfferOpen) return null;
                              return (
                                <div data-testid="conceded-goal-zone-offer" className="mb-3 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2">
                                  <p className="text-sm text-zinc-100">Gol sofrido sem região. Se quiser, marque a zona.</p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      className="min-h-9 rounded-md border border-zinc-600 px-3 text-xs font-bold uppercase text-zinc-100"
                                      onClick={() => setConcededZonePickerOpen((open) => !open)}
                                    >
                                      Marcar zona
                                    </button>
                                    <button
                                      type="button"
                                      className="min-h-9 rounded-md border border-zinc-700 px-3 text-xs font-bold uppercase text-zinc-300"
                                      onClick={() => setConcededZoneOfferOpen(false)}
                                    >
                                      Agora não
                                    </button>
                                  </div>
                                  {concededZonePickerOpen ? (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                      {SHOT_ORIGIN_ZONES.map((zone) => (
                                        <button
                                          key={zone.id}
                                          type="button"
                                          className="min-h-9 rounded-md border border-zinc-700 px-2 text-[11px] font-bold text-zinc-100"
                                          onClick={() => {
                                            void (async () => {
                                              if (!onSave) return;
                                              const nextLog = (selectedMatch.postMatchEventLog || []).map((event) => (
                                                event.id === pending.id ? { ...event, shotOriginZone: zone.id as ShotOriginZone } : event
                                              ));
                                              const updated = { ...selectedMatch, postMatchEventLog: nextLog };
                                              const saved = await onSave(updated, { source: 'manual' });
                                              if (saved && typeof saved === 'object' && 'id' in saved) setSelectedMatch(saved as MatchRecord);
                                              else setSelectedMatch(updated);
                                              setConcededZoneOfferOpen(false);
                                              setConcededZonePickerOpen(false);
                                            })();
                                          }}
                                        >
                                          {zone.short}
                                        </button>
                                      ))}
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })()}
                            {matchNeedsEventLogFetch(selectedMatch) || eventLogLoading ? (
                              <p className="text-zinc-400 text-sm font-bold">Carregando lances.</p>
                            ) : (() => {
                              const names: Record<string, string> = {};
                              players.forEach((player) => {
                                names[String(player.id).trim()] = (player.name || '').trim() || athleteRosterLabel(player).label;
                              });
                              const rows = listPostMatchEvents(selectedMatch.postMatchEventLog, names);
                              if (rows.length === 0) {
                                return <p className="text-zinc-500 text-sm">Nenhum lance gravado nesta partida.</p>;
                              }
                              return (
                                <ol className="space-y-2 max-h-80 overflow-y-auto">
                                  {rows.map((row) => (
                                    <li key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs">
                                      <span className="text-zinc-400 font-mono">{row.period} {row.time}</span>
                                      <span className="text-white font-bold">{row.player}</span>
                                      <span className="text-[#00f0ff]">{row.action}</span>
                                      {row.assist ? <span className="text-amber-200">assist. {row.assist}</span> : null}
                                      <span className="text-zinc-500">{row.zone}</span>
                                    </li>
                                  ))}
                                </ol>
                              );
                            })()}
                          </div>
                        )}
                    </div>
                </div>
            )}

                    {/* Modal de Confirmação para Iniciar Scout */}
                    {showStartScoutConfirmation && selectedScheduledMatch && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
                            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
                                {/* Header */}
                                <div className="flex items-center justify-between p-6 border-b border-zinc-800">
                                    <div className="flex items-center gap-3">
                                        <Play className="text-[#00f0ff]" size={24} />
                                        <h3 className="text-xl font-black text-white uppercase tracking-wide">Confirmar Início do Scout</h3>
                                    </div>
                                    <button
                                        onClick={() => setShowStartScoutConfirmation(false)}
                                        className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                                    >
                                        <X size={20} className="text-zinc-500 hover:text-white" />
                                    </button>
                                </div>

                                {/* Content */}
                                <div className="p-6">
                                    <p className="text-zinc-400 text-sm mb-6">
                                        Confirme os dados antes de iniciar a coleta:
                                    </p>

                                    {/* Resumo da Partida */}
                                    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-4">
                                        <h4 className="text-white font-bold text-sm mb-3 uppercase">Partida</h4>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-zinc-400">Adversário:</span>
                                                <span className="text-white font-bold">{selectedScheduledMatch.opponent || '-'}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-zinc-400">Data:</span>
                                                <span className="text-white font-bold">{formatDate(selectedScheduledMatch.date)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-zinc-400">Competição:</span>
                                                <span className="text-white font-bold">{selectedScheduledMatch.competition || '-'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Resumo do Tipo de Partida */}
                                    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-4">
                                        <h4 className="text-white font-bold text-sm mb-3 uppercase">Tipo de Partida</h4>
                                        <p className="text-white text-sm">
                                            {preparationMatchType === 'normal' && 'Partida Normal (dois tempos de 20 minutos)'}
                                            {preparationMatchType === 'extraTime' && `Com Acréscimo (${preparationExtraTimeMinutes} minutos)`}
                                            {preparationMatchType === 'penalties' && 'Direto para Pênaltis'}
                                            {preparationMatchType === 'extraTimePenalties' && `Acréscimo + Pênaltis (${preparationExtraTimeMinutes} minutos)`}
                                        </p>
                                    </div>

                                    {/* Resumo dos Atletas Selecionados */}
                                    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-6">
                                        <h4 className="text-white font-bold text-sm mb-3 uppercase">
                                            Atletas Selecionados ({selectedPlayersForMatch.size})
                                        </h4>
                                        <div className="max-h-40 overflow-y-auto space-y-1">
                                            {Array.from(selectedPlayersForMatch).map((playerId) => {
                                                const player = players.find(p => String(p.id).trim() === playerId);
                                                if (!player) return null;
                                                return (
                                                    <div key={playerId} className="text-sm text-zinc-300">
                                                        #{player.jerseyNumber} {player.name} ({player.position})
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Botões */}
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setShowStartScoutConfirmation(false)}
                                            className="flex-1 px-4 py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-bold uppercase text-xs rounded-xl transition-colors"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (selectedPlayersForMatch.size === 0) return;
                                                const ids = Array.from(selectedPlayersForMatch);
                                                const scheduled = selectedScheduledMatch;
                                                void persistPrepSelection(ids).finally(() => {
                                                const existing = findCollectedMatchForFixture(
                                                    matches || [],
                                                    {
                                                        date: scheduled.date,
                                                        opponent: scheduled.opponent || '',
                                                        competition: scheduled.competition,
                                                        time: scheduled.time,
                                                    },
                                                    { scheduled: championshipMatches }
                                                );
                                                const persisted = prepSavedIdBySessionRef.current.get(prepSessionRef.current) || '';
                                                const matchId = isPersistedServerMatchId(persisted)
                                                    ? persisted
                                                    : (existing?.id || draftIdForChampionshipMatch(scheduled.id));
                                                openRealtimeScout({
                                                    matchId,
                                                    agendaMatchId: scheduled.id,
                                                    date: scheduled.date,
                                                    time: scheduled.time,
                                                    scheduledBaseCount: scheduledPeerCount(
                                                        scheduled.date,
                                                        scheduled.opponent,
                                                        scheduled.competition
                                                    ),
                                                    opponent: scheduled.opponent || '',
                                                    competition: scheduled.competition,
                                                    location:
                                                        scheduled.location?.trim() ||
                                                        existing?.location?.trim() ||
                                                        undefined,
                                                    players: players || [],
                                                    teams: teams || [],
                                                    matchType: preparationMatchType,
                                                    extraTimeMinutes: preparationExtraTimeMinutes,
                                                    selectedPlayerIds: ids,
                                                    lineup: prepBallStart && prepCourtIds.length === 5
                                                        ? {
                                                            players: prepCourtIds,
                                                            bench: ids.filter((id) => !prepCourtIds.includes(id)),
                                                            ballPossessionStart: prepBallStart,
                                                            selectedPlayerIds: ids,
                                                        }
                                                        : undefined,
                                                });
                                                setShowStartScoutConfirmation(false);
                                                });
                                            }}
                                            data-testid="prep-confirm-start-scout"
                                            disabled={selectedPlayersForMatch.size === 0}
                                            className="flex-1 px-4 py-3 bg-[#00f0ff] hover:bg-[#00d9e6] text-black font-black uppercase text-xs rounded-xl transition-colors shadow-[0_0_15px_rgba(0,240,255,0.3)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                                        >
                                            Confirmar e Iniciar
                                        </button>
                                    </div>
                                    {selectedPlayersForMatch.size === 0 && (
                                        <p className="text-amber-400 text-xs text-center mt-3">Selecione pelo menos um atleta para iniciar o scout.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {viewMode === 'form' && (
                <>
            {/* Badge de Partida Salva */}
            {isViewMode && savedMatchId && (
                <div className="bg-green-500/20 border-2 border-green-500 rounded-xl p-4 mb-6">
                    <div className="flex items-center justify-center gap-2">
                        <Save className="text-green-400" size={20} />
                        <span className="text-green-400 font-black text-sm uppercase">Partida Salva - Modo Visualização</span>
                    </div>
                    <p className="text-zinc-400 text-xs text-center mt-2">Esta partida está bloqueada para edição. Nenhuma alteração pode ser feita.</p>
                </div>
            )}
            
            {/* Formulário de Nova Partida / Input de Dados */}
                    {/* Cronômetro */}
                    <div className="bg-black rounded-3xl border border-zinc-900 p-6 shadow-lg mb-6">
                        <div className="flex items-center justify-center gap-6">
                            <div className="text-center">
                                <p className="text-zinc-400 text-xs font-bold uppercase mb-2">Cronômetro</p>
                                <p className="text-[#00f0ff] text-6xl font-black font-mono">{formatTimerTime(elapsedTime)}</p>
                            </div>
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => setTimerRunning(!timerRunning)}
                                    className="flex items-center justify-center gap-2 bg-[#00f0ff] hover:bg-[#60a5fa] text-black font-bold uppercase text-sm px-6 py-3 rounded-xl transition-colors"
                                >
                                    {timerRunning ? <Pause size={20} /> : <Play size={20} />}
                                    {timerRunning ? 'Pausar' : 'Iniciar'}
                                </button>
                                <button
                                    onClick={() => {
                                        setTimerRunning(false);
                                        setElapsedTime(0);
                                    }}
                                    className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold uppercase text-sm px-6 py-3 rounded-xl transition-colors"
                                >
                                    <RotateCcw size={20} />
                                    Resetar
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Placar Centralizado */}
                    {opponent && (
                        <div className="bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-2 border-[#00f0ff]/30 rounded-3xl p-6 shadow-2xl mb-6">
                            <div className="flex flex-col items-center justify-center">
                                {/* Nomes das Equipes */}
                                <div className="flex items-center justify-center gap-4 mb-4">
                                    <div className="text-center">
                                        <p className="text-zinc-400 text-xs font-bold uppercase mb-1">Nossa Equipe</p>
                                        <p className="text-white text-xl font-black">{teamName}</p>
                                    </div>
                                    <div className="text-[#00f0ff] text-3xl font-black">X</div>
                                    <div className="text-center">
                                        <p className="text-zinc-400 text-xs font-bold uppercase mb-1">Adversário</p>
                                        <p className="text-white text-xl font-black">{opponent}</p>
                                    </div>
                                </div>
                                
                                {/* Placar */}
                                <div className="flex items-center justify-center gap-6 mb-4">
                                    <div className="text-center">
                                        <p className="text-zinc-500 text-xs font-bold uppercase mb-1">Gols Feitos</p>
                                        <p className="text-[#00f0ff] text-5xl font-black">{totalGoalsScored}</p>
                                    </div>
                                    <div className="text-zinc-600 text-2xl font-black">-</div>
                                    <div className="text-center">
                                        <p className="text-zinc-500 text-xs font-bold uppercase mb-1">Gols Tomados</p>
                                        <p className="text-red-400 text-5xl font-black">{totalGoalsConceded}</p>
                                    </div>
                                </div>
                                
                                {/* Mensagem de Status */}
                                <div className={`${scoreMessage.bgColor} ${scoreMessage.borderColor} border-2 rounded-xl px-6 py-2 ${scoreMessage.color} font-black text-sm uppercase`}>
                                    {scoreMessage.text}
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Header / Controls */}
                    <div className="bg-black p-6 rounded-3xl border border-zinc-900 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
                <div className="flex-1 w-full">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                        <button
                            type="button"
                            onClick={handleBackToCalendar}
                            className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white font-bold uppercase text-xs px-3 py-2 rounded-xl transition-colors"
                        >
                            <ArrowLeft size={16} /> Voltar ao Calendário
                        </button>
                    </div>
                    <h2 className="text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
                        <Table className="text-[#00f0ff]" /> Input de Dados (Tempo Real)
                    </h2>
                    <p className="text-zinc-500 text-xs font-bold mt-1">Preenchimento manual para controle e alimentação do sistema.</p>
                </div>
                
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex gap-2">
                        {isCreatingNew ? (
                            <>
                                <button 
                                    onClick={handleSave}
                                    disabled={isViewMode}
                                    className="flex items-center gap-2 bg-green-500 hover:bg-green-400 disabled:bg-zinc-800 disabled:opacity-50 text-black disabled:text-zinc-500 px-4 py-2 font-bold uppercase text-xs rounded-xl transition-colors h-[34px] shadow-[0_0_15px_rgba(34,197,94,0.3)] disabled:shadow-none"
                                >
                                    <Save size={16} /> Salvar no Sistema
                                </button>
                            </>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Interface Dinâmica - Jogadores em Quadra + Estatísticas */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Coluna de Jogadores em Quadra (Lado Esquerdo) */}
                <div className="lg:col-span-1 bg-black rounded-3xl border border-zinc-900 p-4">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-white font-bold uppercase text-sm flex items-center gap-2">
                            <Users size={16} className="text-[#00f0ff]" /> Jogadores em Quadra
                        </h3>
                    </div>
                    
                    {/* Lista de todos os jogadores para seleção manual */}
                    <div className="mb-4 p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                        <p className="text-zinc-400 text-[10px] font-bold uppercase mb-2">Selecionar Jogadores:</p>
                        <div className="space-y-2 max-h-[200px] overflow-y-auto">
                            {players.filter(p => (p as any).status === 'Ativo' || !(p as any).status).map(player => {
                                const isInField = playersInField.has(String(player.id).trim());
                                return (
                                    <label key={player.id} className="flex items-center gap-2 cursor-pointer hover:bg-zinc-900 p-2 rounded">
                                        <input
                                            type="checkbox"
                                            checked={isInField}
                                            onChange={(e) => {
                                                const newSet = new Set(playersInField);
                                                if (e.target.checked) {
                                                    newSet.add(String(player.id).trim());
                                                } else {
                                                    newSet.delete(String(player.id).trim());
                                                    // Se remover da quadra e estava selecionado, limpar seleção
                                                    if (selectedPlayerId === String(player.id).trim()) {
                                                        setSelectedPlayerId(null);
                                                    }
                                                }
                                                setPlayersInField(newSet);
                                            }}
                                            className="w-4 h-4 text-[#00f0ff] bg-zinc-900 border-zinc-700 rounded focus:ring-[#00f0ff]"
                                        />
                                        <span className="text-white text-[10px] font-bold">#{player.jerseyNumber} {player.name}</span>
                                        {player.position && <span className="block text-[9px] text-zinc-400 mt-0.5">{player.position === 'Goleiro' ? '🥅 Goleiro' : player.position}</span>}
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    {/* Lista de jogadores em quadra */}
                    <div className="space-y-3 max-h-[500px] overflow-y-auto">
                        {Array.from(playersInField).length === 0 ? (
                            <div className="text-center py-8 text-zinc-600 text-xs">
                                <p>Nenhum jogador selecionado</p>
                                <p className="mt-2 text-[10px]">Marque os jogadores acima</p>
                            </div>
                        ) : (
                            players.filter(p => playersInField.has(String(p.id).trim())).map(player => {
                                const entry = entries.find(e => String(e.athleteId).trim() === String(player.id).trim());
                                const isSelected = selectedPlayerId === String(player.id).trim();
                                const isInjured = isPlayerInjured(player);
                                const isSuspended = isPlayerSuspended(player.id);
                                const yellowCards = getYellowCardCount(player.id);
                                const isDisabled = isSuspended || isInjured;
                                
                                return (
                                    <button
                                        key={player.id}
                                        onClick={() => {
                                            if (isViewMode) return;
                                            setSelectedPlayerId(String(player.id).trim());
                                        }}
                                        disabled={isViewMode}
                                        className={`w-full p-2.5 rounded-xl border-2 transition-all text-left ${
                                            isSelected 
                                                ? 'border-[#00f0ff] bg-[#00f0ff]/10 shadow-[0_0_20px_rgba(0,240,255,0.5)]' 
                                                : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                                        } ${isDisabled ? 'opacity-60' : ''}`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className={`w-10 h-10 rounded-full overflow-hidden border-2 ${isSelected ? 'border-[#00f0ff]' : 'border-zinc-700'} bg-zinc-900 flex-shrink-0`}>
                                                {player.photoUrl ? (
                                                    <img src={player.photoUrl} alt={player.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-zinc-500 text-[10px] font-bold">
                                                        {player.name?.substring(0, 2).toUpperCase() || '??'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-white font-bold text-xs truncate">{player.name}</p>
                                                <p className={`text-[10px] ${player.position === 'Goleiro' ? 'text-amber-400' : 'text-zinc-400'}`}>#{player.jerseyNumber} • {player.position === 'Goleiro' ? '🥅 Goleiro' : (player.position || '—')}</p>
                                                {entry && (
                                                    <div className="flex items-center gap-2 mt-0.5 text-[9px]">
                                                        {entry.goals > 0 && <span className="text-[#ccff00] font-bold">⚽{entry.goals}</span>}
                                                        {entry.assists > 0 && <span className="text-blue-400 font-bold">🎯{entry.assists}</span>}
                                                        {yellowCards > 0 && <span className="text-yellow-400 font-bold">🟨{yellowCards}</span>}
                                                        {entry.card.includes('Vermelho') && <span className="text-red-400 font-bold">🟥</span>}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Botões de Estatísticas (Lado Direito) */}
                <div className="lg:col-span-3 bg-black rounded-3xl border border-zinc-900 p-6">
                    <h3 className="text-white font-bold uppercase text-sm mb-4 flex items-center gap-2">
                        <Target size={16} className="text-[#00f0ff]" /> Estatísticas
                        {selectedPlayerId && (
                            <span className="text-zinc-500 text-xs font-normal">
                                (Selecionado: {players.find(p => String(p.id).trim() === selectedPlayerId)?.name})
                            </span>
                        )}
                    </h3>
                    
                    {!selectedPlayerId && (
                        <div className="text-center py-12 text-zinc-500">
                            <Users size={48} className="mx-auto mb-4 opacity-50" />
                            <p className="text-sm font-bold">Selecione um jogador para começar</p>
                            <p className="text-xs mt-2">Clique em um jogador em quadra à esquerda</p>
                        </div>
                    )}

                    {selectedPlayerId && (() => {
                        const currentEntry = entries.find(e => String(e.athleteId).trim() === selectedPlayerId);
                        return (
                            <>
                            {/* Botões ENTRADA/SAÍDA grandes */}
                            {currentMatchId && (
                                <div className="grid grid-cols-2 gap-4 mb-6">
                                    <button
                                        onClick={handleEntryButtonClick}
                                        className="bg-green-600 hover:bg-green-500 text-white font-black uppercase text-lg py-6 rounded-xl transition-all shadow-[0_0_20px_rgba(34,197,94,0.4)] flex items-center justify-center gap-3 active:scale-95"
                                    >
                                        <ArrowUpDown size={24} />
                                        ENTRADA
                                    </button>
                                    <button
                                        onClick={handleExitButtonClick}
                                        className="bg-red-600 hover:bg-red-500 text-white font-black uppercase text-lg py-6 rounded-xl transition-all shadow-[0_0_20px_rgba(239,68,68,0.4)] flex items-center justify-center gap-3 active:scale-95"
                                    >
                                        <ArrowUpDown size={24} />
                                        SAÍDA
                                    </button>
                                </div>
                            )}
                            
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {/* Gols */}
                                <StatButton 
                                    label="GOL" 
                                    color="bg-white text-black border-white" 
                                    icon={Goal} 
                                    onClick={() => handleStatButtonClick('goals')}
                                    onDecrement={() => handleStatButtonDecrement('goals')}
                                    value={currentEntry?.goals || 0}
                                />
                                
                                {/* Assistências */}
                                <StatButton 
                                    label="ASSISTÊNCIA" 
                                    color="bg-blue-600 text-white border-blue-600" 
                                    icon={Target} 
                                    onClick={() => handleStatButtonClick('assists')}
                                    onDecrement={() => handleStatButtonDecrement('assists')}
                                    value={currentEntry?.assists || 0}
                                />
                                
                                {/* Passes Certos */}
                                <StatButton 
                                    label="PASSE CERTO" 
                                    color="bg-[#00f0ff] text-black border-[#00f0ff]" 
                                    icon={Target} 
                                    onClick={() => handleStatButtonClick('passesCorrect')}
                                    onDecrement={() => handleStatButtonDecrement('passesCorrect')}
                                    value={currentEntry?.passesCorrect || 0}
                                />
                                
                                {/* Chutes no Gol */}
                                <StatButton 
                                    label="CHUTE NO GOL" 
                                    color="bg-[#ccff00] text-black border-[#ccff00]" 
                                    icon={Target} 
                                    onClick={() => handleStatButtonClick('shotsOn')}
                                    onDecrement={() => handleStatButtonDecrement('shotsOn')}
                                    value={currentEntry?.shotsOn || 0}
                                />
                                
                                {/* Desarme com Posse */}
                                <StatButton 
                                    label="DESARME (POSSE)" 
                                    color="bg-emerald-500 text-white border-emerald-500" 
                                    icon={Shield} 
                                    onClick={() => handleStatButtonClick('tacklesPossession')}
                                    onDecrement={() => handleStatButtonDecrement('tacklesPossession')}
                                    value={currentEntry?.tacklesPossession || 0}
                                />
                                
                                {/* Desarme sem Posse */}
                                <StatButton 
                                    label="DESARME (S/POSSE)" 
                                    color="bg-yellow-500 text-black border-yellow-500" 
                                    icon={Shield} 
                                    onClick={() => handleStatButtonClick('tacklesNoPossession')}
                                    onDecrement={() => handleStatButtonDecrement('tacklesNoPossession')}
                                    value={currentEntry?.tacklesNoPossession || 0}
                                />
                                
                                {/* Desarme Contra-Ataque */}
                                <StatButton 
                                    label="DESARME NO CONTRA-ATAQUE" 
                                    color="bg-green-600 text-white border-green-600" 
                                    icon={Zap} 
                                    onClick={() => handleStatButtonClick('tacklesCounter')}
                                    onDecrement={() => handleStatButtonDecrement('tacklesCounter')}
                                    value={currentEntry?.tacklesCounter || 0}
                                />
                                
                                {/* Passes Errados */}
                                <StatButton 
                                    label="PASSE ERRADO" 
                                    color="bg-red-600 text-white border-red-600" 
                                    icon={AlertTriangle} 
                                    onClick={() => handleStatButtonClick('passesWrong')}
                                    onDecrement={() => handleStatButtonDecrement('passesWrong')}
                                    value={currentEntry?.passesWrong || 0}
                                />
                                
                                {/* Chutes para Fora */}
                                <StatButton 
                                    label="CHUTE P/ FORA" 
                                    color="bg-orange-600 text-white border-orange-600" 
                                    icon={Target} 
                                    onClick={() => handleStatButtonClick('shotsOff')}
                                    onDecrement={() => handleStatButtonDecrement('shotsOff')}
                                    value={currentEntry?.shotsOff || 0}
                                />
                                
                                {/* Erro de Transição */}
                                <StatButton 
                                    label="ERRO TRANSIÇÃO" 
                                    color="bg-red-700 text-white border-red-700" 
                                    icon={ArrowRightLeft} 
                                    onClick={() => handleStatButtonClick('transitionError')}
                                    onDecrement={() => handleStatButtonDecrement('transitionError')}
                                    value={currentEntry?.transitionError || 0}
                                />
                                
                                {/* RPE - Percepção Subjetiva de Esforço */}
                                <StatButton 
                                    label="RPE (0-10)" 
                                    color="bg-purple-600 text-white border-purple-600" 
                                    icon={Activity} 
                                    onClick={() => handleStatButtonClick('rpe')}
                                    onDecrement={() => handleStatButtonDecrement('rpe')}
                                    value={currentEntry?.rpe || 5}
                                />
                                
                                {/* Cartão Amarelo */}
                                <button 
                                    onClick={() => handleCardClick('Amarelo')}
                                    className={`bg-yellow-500 text-black border-yellow-500 border p-4 font-bold uppercase tracking-tight text-xs hover:opacity-90 active:scale-95 transition-all shadow-lg flex flex-col items-center justify-center gap-2 rounded-xl min-h-[100px] ${
                                        currentEntry?.card?.includes('Amarelo') ? 'ring-4 ring-yellow-300' : ''
                                    }`}
                                >
                                    <Square size={24} strokeWidth={3} />
                                    <span>CARTÃO AMARELO</span>
                                    <span className="text-2xl font-black">
                                        {currentEntry?.card === 'Amarelo' ? '1' : 
                                         currentEntry?.card === 'Amarelo/Vermelho' || currentEntry?.card === 'Amarelo/Amarelo/Vermelho' ? '2' : '0'}
                                    </span>
                                </button>
                                
                                {/* Cartão Vermelho */}
                                <button 
                                    onClick={() => handleCardClick('Vermelho')}
                                    className={`bg-red-600 text-white border-red-600 border p-4 font-bold uppercase tracking-tight text-xs hover:opacity-90 active:scale-95 transition-all shadow-lg flex flex-col items-center justify-center gap-2 rounded-xl min-h-[100px] ${
                                        currentEntry?.card?.includes('Vermelho') ? 'ring-4 ring-red-400' : ''
                                    }`}
                                >
                                    <Square size={24} strokeWidth={3} />
                                    <span>CARTÃO VERMELHO</span>
                                    <span className="text-2xl font-black">
                                        {currentEntry?.card?.includes('Vermelho') ? '1' : '0'}
                                    </span>
                                </button>
                            </div>

                        </>
                        );
                    })()}
                </div>
            </div>

            {/* Bottom Row - Goals Conceded Input for Match Record */}
            <div className="mt-4 print:border border-zinc-800 p-4 rounded-3xl bg-black">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                        <h3 className="text-white font-bold uppercase text-xs">Gols Tomados:</h3>
                        {goalsConcededSaved && goalsConceded.length > 0 && (
                            <span className="text-[#00f0ff] text-[10px] font-bold uppercase flex items-center gap-1">
                                ✓ Salvos
                            </span>
                        )}
                    </div>
                <div className="flex items-center gap-4">
                        <span className="text-zinc-400 text-[10px] font-bold uppercase">Total:</span>
                        <span className="text-white text-lg font-black">{goalsConceded.length}</span>
                        <button 
                            onClick={addGoalConceded}
                            className="text-[#ff0055] hover:text-[#ff3377] text-xs font-black px-2 py-1 border border-[#ff0055]/30 rounded hover:border-[#ff0055] transition-colors"
                            title="Adicionar gol tomado"
                        >
                            + Adicionar Gol
                        </button>
                    </div>
                </div>
                
                {goalsConceded.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {goalsConceded.map((goalConceded, idx) => (
                            <div key={goalConceded.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 flex flex-col gap-2">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] text-zinc-400 font-bold uppercase">Gol {idx + 1}</span>
                                    {goalsConceded.length > 1 && (
                                        <button 
                                            onClick={() => removeGoalConceded(goalConceded.id)}
                                            className="text-red-400 hover:text-red-300 text-xs font-black"
                                            title="Remover gol"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[9px] text-zinc-500 font-bold uppercase">Tempo:</label>
                                        <input
                                            type="text"
                                            value={goalConceded.time || ''}
                                            onChange={e => updateGoalConcededTime(goalConceded.id, e.target.value)}
                                            placeholder="MM:SS"
                                            className="bg-black border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-[#ff0055] text-xs font-mono"
                                        />
                                        <button
                                            onClick={() => {
                                                const currentTime = formatEventTime(elapsedTime);
                                                updateGoalConcededTime(goalConceded.id, currentTime);
                                            }}
                                            className="text-[#00f0ff] hover:text-[#60a5fa] text-[9px] font-bold uppercase mt-1"
                                        >
                                            Usar tempo do cronômetro
                                        </button>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[9px] text-zinc-500 font-bold uppercase">Método:</label>
                                        <select
                                            value={goalConceded.method || ''}
                                            onChange={e => updateGoalConcededMethod(goalConceded.id, e.target.value)}
                                            className="bg-black border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-[#ff0055] text-xs"
                                        >
                                            <option value="">Selecione...</option>
                                            {GOAL_METHODS.map(method => (
                                                <option key={method} value={method}>{method}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-zinc-600 text-sm">
                        <p>Nenhum gol tomado registrado.</p>
                        <p className="text-[10px] mt-2">Clique em "+ Adicionar Gol" para começar.</p>
                    </div>
                )}
                
                {goalsConceded.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-zinc-800 flex justify-end">
                        <button 
                            onClick={handleSaveGoalsConceded}
                            className={`flex items-center gap-2 px-4 py-2 font-bold uppercase text-xs rounded-xl transition-colors ${
                                goalsConcededSaved 
                                    ? 'bg-[#00f0ff] hover:bg-[#60a5fa] text-black' 
                                    : 'bg-[#ff0055] hover:bg-[#ff3377] text-white'
                            }`}
                        >
                            <Save size={16} /> 
                            {goalsConcededSaved ? 'Gols Tomados Salvos ✓' : 'Salvar Gols Tomados'}
                        </button>
                </div>
                )}
            </div>

            {/* Seção de Entradas e Saídas */}
            {currentMatchId && (
                <div className="mt-6 bg-black rounded-3xl border border-zinc-900 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <ArrowUpDown className="text-[#00f0ff]" size={20} />
                            <h3 className="text-white font-bold uppercase text-sm">Entradas e Saídas</h3>
                        </div>
                        <button
                            onClick={handleSaveTimeControls}
                            className="flex items-center gap-2 bg-[#00f0ff] hover:bg-[#60a5fa] text-black px-4 py-2 font-bold uppercase text-xs rounded-xl transition-colors"
                        >
                            <Save size={16} /> Salvar Tempos
                        </button>
                    </div>

                    {isLoadingTimeControls ? (
                        <div className="text-center py-8 text-zinc-500">
                            <p>Carregando controles de tempo...</p>
                        </div>
                    ) : timeControls.length === 0 ? (
                        <div className="text-center py-8 text-zinc-500">
                            <p className="text-sm">Nenhum controle de tempo registrado.</p>
                            <p className="text-xs mt-2">Use os botões ENTRADA/SAÍDA acima para registrar tempos.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-zinc-950 text-[10px] text-zinc-400 uppercase tracking-wider font-bold border-b border-zinc-800">
                                        <th className="p-3 border-r border-zinc-900">Jogador</th>
                                        <th className="p-3 border-r border-zinc-900">Entradas/Saídas</th>
                                        <th className="p-3 text-center">Tempo Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {timeControls.map((tc) => {
                                        const player = players.find(p => String(p.id).trim() === tc.playerId);
                                        const parseTime = (timeStr: string): number => {
                                            if (!timeStr) return 0;
                                            const parts = timeStr.split(':');
                                            if (parts.length !== 2) return 0;
                                            const minutes = parseInt(parts[0], 10) || 0;
                                            const seconds = parseInt(parts[1], 10) || 0;
                                            return minutes + (seconds / 60);
                                        };
                                        
                                        const calculateTotal = () => {
                                            let total = 0;
                                            tc.timeEntries.forEach(entry => {
                                                if (entry.entryTime && entry.exitTime) {
                                                    const entryMin = parseTime(entry.entryTime);
                                                    const exitMin = parseTime(entry.exitTime);
                                                    if (exitMin > entryMin) {
                                                        total += exitMin - entryMin;
                                                    }
                                                }
                                            });
                                            return total;
                                        };
                                        
                                        const totalTime = calculateTotal();
                                        const formatTime = (minutes: number): string => {
                                            const mins = Math.floor(minutes);
                                            const secs = Math.round((minutes - mins) * 60);
                                            return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
                                        };

                                        return (
                                            <tr key={tc.id} className="border-b border-zinc-900 hover:bg-zinc-950">
                                                <td className="p-3 border-r border-zinc-900 text-white text-xs font-bold">
                                                    {player?.name || 'Jogador não encontrado'}
                                                </td>
                                                <td className="p-3 border-r border-zinc-900">
                                                    <div className="flex flex-col gap-1">
                                                        {tc.timeEntries.map((entry, idx) => (
                                                            <div key={idx} className="text-xs text-zinc-400">
                                                                {entry.entryTime || '--'} → {entry.exitTime || '--'}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </td>
                                                <td className="p-3 text-center text-white text-xs font-bold">
                                                    {formatTime(totalTime)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
                </>
            )}

            {/* Modal de Seleção de Tempo */}
            <TimeSelectionModal
                isOpen={showTimeModal}
                onClose={() => setShowTimeModal(false)}
                onConfirm={handleTimeModalConfirm}
                title={timeModalType === 'entry' ? 'Registrar Entrada' : 'Registrar Saída'}
            />

            {/* Modal de Tipo de Partida */}
            <MatchTypeModal
                isOpen={showMatchTypeModal}
                onClose={() => setShowMatchTypeModal(false)}
                onConfirm={(matchType, extraTimeMinutes) => {
                    setSelectedMatchType(matchType);
                    if (extraTimeMinutes) {
                        setSelectedExtraTimeMinutes(extraTimeMinutes);
                    }
                    setShowMatchTypeModal(false);
                    // Partida salva: não abrir aba ainda — exibir tela de seleção de atletas; só depois abrir a nova aba
                    if (selectedMatch) {
                        setShowRealtimePrepForSavedMatch(true);
                    }
                }}
            />

            {/* Janela de Coleta da Partida */}
            {selectedMatch && (
                <MatchScoutingWindow
                    isOpen={showScoutingWindow}
                    onClose={() => {
                        setShowScoutingWindow(false);
                        setSelectedMatchType('normal');
                        setSelectedExtraTimeMinutes(5);
                        setSelectedPlayersForMatch(new Set());
                    }}
                    match={selectedMatch}
                    players={players || []}
                    teams={teams || []}
                    matchType={selectedMatchType}
                    extraTimeMinutes={selectedExtraTimeMinutes}
                    selectedPlayerIds={
                        isScheduledMatch() && selectedPlayersForMatch.size > 0
                            ? Array.from(selectedPlayersForMatch)
                            : selectedMatch?.lineup?.selectedPlayerIds?.length
                              ? selectedMatch.lineup.selectedPlayerIds.map((id) => String(id).trim())
                              : undefined
                    }
                    mode="realtime"
                    onSave={async (saved, options) => {
                        const result = await onSave?.(saved, options);
                        if (result?.id) {
                            setSelectedMatch((prev) =>
                                prev ? { ...prev, ...result, id: result.id } : result
                            );
                        }
                        if (options?.source === 'autosave') return result;
                        if (!result?.id) return result;
                        if (options?.saveAsIncomplete) {
                            handleBackToCalendar();
                            return result;
                        }
                        setShowScoutingWindow(false);
                        setSelectedMatchType('normal');
                        setSelectedExtraTimeMinutes(5);
                        setSelectedPlayersForMatch(new Set());
                        return result;
                    }}
                    onCollectionFinalized={(matchId) => {
                        setShowScoutingWindow(false);
                        setShowRealtimePrepForSavedMatch(false);
                        setIsCreatingNew(false);
                        setSelectedPlayersForMatch(new Set());
                        if (matchId) {
                            setSelectedMatch((prev) =>
                                prev
                                    ? { ...prev, id: matchId, status: 'encerrado' }
                                    : prev
                            );
                        }
                    }}
                />
            )}
        </div>
    );
};

// v1.0.1 - Deduplication sync fix
