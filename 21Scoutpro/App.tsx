import React, { useMemo, useState, useEffect, useRef, Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { Login } from './components/Login';
import { AuthEmailAction, AuthEmailActionKind } from './components/AuthEmailAction';
import { SignUp } from './components/SignUp';
import { WelcomeWizard } from './components/onboarding/WelcomeWizard';
import { LegalPage } from './components/legal/LegalPage';
const LandingPage = React.lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const JacksonPollock7Page = React.lazy(() =>
  import('./components/calculator/JacksonPollock7Page').then((m) => ({ default: m.JacksonPollock7Page }))
);
const ScoutVideoUpgradePage = React.lazy(() =>
  import('./components/whatsappVideo/ScoutVideoUpgradePage').then((m) => ({
    default: m.ScoutVideoUpgradePage,
  }))
);
import { TrialBanner } from './components/TrialBanner';
import { AppInitSkeleton } from './components/AppInitSkeleton';
import { isLocalQuadraPreview, QuadraScoutPreview } from './components/liveScout/QuadraScoutPreview';
import { ColetaMobilePreview, isLocalColetaPreview } from './components/liveScout/ColetaMobilePreview';
import { OnboardingChecklist } from './components/OnboardingChecklist';
import { authApi } from './services/api';
import { useSubscription } from './hooks/useSubscription';
import { GeneralScout } from './components/GeneralScout';
import { PhysicalScout } from './components/PhysicalScout';
import { PhysicalAssessmentTab } from './components/PhysicalAssessment'; 
import { VideoScout } from './components/VideoScout';
import { Settings } from './components/Settings';
import { ScoutTable } from './components/ScoutTable';
import { TeamManagement } from './components/TeamManagement';
import { ManagementReport } from './components/ManagementReport';
import { StatsRanking } from './components/StatsRanking';
import { Schedule } from './components/Schedule';
import { PseTab } from './components/PseTab';
import { PsrTab } from './components/PsrTab';
import { WellnessTab } from './components/WellnessTab';
import { LoadingMessage } from './components/LoadingMessage';
import { ChampionshipTable, ChampionshipMatch } from './components/ChampionshipTable';
import { SuspensionsAlert } from './components/SuspensionsAlert';
import { InjuredPlayersAlert } from './components/InjuredPlayersAlert';
import { TabBackgroundWrapper } from './components/TabBackgroundWrapper';
import { EmBreve } from './components/EmBreve';
import { AdminHub } from './components/admin/AdminHub';
import { NextMatchAlert } from './components/NextMatchAlert';
import { DashboardTodayBlock } from './components/DashboardTodayBlock';
import { DashboardSquadAvailability } from './components/DashboardSquadAvailability';
import { DashboardNextGameCard } from './components/DashboardNextGameCard';
import { DashboardConditionCard } from './components/DashboardConditionCard';
import { FirstMatchOnboarding } from './components/FirstMatchOnboarding';
import { DashboardNewGame } from './components/DashboardNewGame';
import { SPORT_CONFIGS } from './constants';
import { BarChart3, Clock, Trophy, Ambulance, UserX, UserCheck, Menu, AlertTriangle, MessageCircle } from 'lucide-react';
import { User, MatchRecord, Player, PhysicalAssessment, WeeklySchedule, StatTargets, PlayerTimeControl, Team, Championship, SubscriptionPlanName } from './types';
import { playersApi, matchesApi, assessmentsApi, schedulesApi, competitionsApi, statTargetsApi, timeControlsApi, championshipMatchesApi, teamsApi, championshipsApi, meApi } from './services/api';
import { toLocalYmd } from './utils/dateUtils';
import { AthleteHome, type AthleteTodayData } from './components/athlete/AthleteHome';
import { AthletePseForm } from './components/athlete/AthletePseForm';
import { AthletePsrForm } from './components/athlete/AthletePsrForm';
import { AthleteWellnessForm } from './components/athlete/AthleteWellnessForm';
import { AthleteProfile } from './components/athlete/AthleteProfile';
import { RealtimeScoutPage } from './components/RealtimeScoutPage';
import { peekOpenMatchAnalysisId, OPEN_MATCH_ANALYSIS_KEY, shouldKeepSessionAfterFinalize } from './utils/openMatchAnalysis';
import { onSoftNavigateDashboard } from './utils/liveScoutExit';
import { peekReturnToGameList } from './utils/finalizedMatchNav';
import { isMatchAnalysisPath, matchAnalysisPath, matchIdFromAnalysisPath } from './utils/matchAnalysisRoute';
import { consumeOpenGameList, OPEN_GAME_LIST_KEY } from './utils/openGameList';
import { analysisHandoffReady, MATCHES_DIRTY_KEY, peekFinalizedMatch } from './utils/finalizedMatchHandoff';
import { isAbortError, shouldClearSessionToken } from './utils/sessionRestore';
import {
  isEmailNotVerifiedSaveError,
  isTrialExpiredSaveError,
  notifyEmailNotVerifiedMatchSave,
  TRIAL_EXPIRED_SAVE_RESULT,
} from './utils/trialExpiredSave';
import { championshipPrepOpenRequest } from './utils/openChampionshipPrep';
import { stashOpenPrep } from './utils/prepReopen';
import { normalizeScheduleDays } from './utils/scheduleUtils';
import { getChampionshipCards, getPlayerStatus } from './utils/championshipCards';
import { upsertMatchRecord } from './utils/matchUpsert';
import {
  SAVE_UNCONFIRMED_MESSAGE,
  isUnconfirmedSaveError,
  verifyPostMatchEventLog,
  warnIfEventLogUnverified,
} from './utils/verifyPostMatchEventLog';
import { isEmptyUnionEventLogError } from './utils/eventLogConflict';
import { isMatchFinalizedForScout, saveLaterUi } from './utils/matchStatus';
import { selectDashboardNextMatch } from './utils/dashboardNextMatch';
import { replaceMatchInList } from './utils/matchListState';
import type { LineupDraftRecord } from './utils/startingLineupDraft';
import { rememberMatchDetail } from './utils/matchEventLog';
import { isEssentialPlanUser, isPerformanceTierUser } from './config';
import { BlogPage } from './components/BlogPage';
import type { BlogLang } from './blog/types';
import { applyRouteMeta } from './utils/seo';
import { track, trackPageView } from './utils/analytics';
import { clearLegacyWellnessLocalStorage } from './utils/wellnessStaffData';
import { userFacingError } from './utils/userFacingError';
import { AssistantChatPage } from './components/assistant/AssistantChatPage';
import { WaMatchReport } from './components/whatsapp/WaMatchReport';
import { WhatsAppReviewPage } from './components/whatsapp/WhatsAppReviewPage';
import { UsageGuidePage } from './components/guide/UsageGuidePage';
import { REVISAO_WHATSAPP_PATH } from './utils/whatsappReview';

const SLIDES = [
    {
        img: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=2070&auto=format&fit=crop",
        quote: "A força do time está em cada membro. A força de cada membro é o time.",
        author: "Phil Jackson"
    },
    {
        img: "https://images.unsplash.com/photo-1551958219-acbc608c6377?q=80&w=2070&auto=format&fit=crop",
        quote: "A disciplina é a ponte entre metas e realizações.",
        author: "Jim Rohn"
    },
    {
        img: "https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=2070&auto=format&fit=crop",
        quote: "Concentre-se em onde você quer chegar, não no que você teme.",
        author: "Tony Robbins"
    },
    {
        img: "https://images.unsplash.com/photo-1517466787929-bc90951d0528?q=80&w=2070&auto=format&fit=crop",
        quote: "Não diminua a meta. Aumente o esforço.",
        author: "Mentalidade de Elite"
    },
    {
        img: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=2070&auto=format&fit=crop",
        quote: "Os vencedores nunca desistem, e os que desistem nunca vencem.",
        author: "Vince Lombardi"
    },
    {
        img: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?q=80&w=2070&auto=format&fit=crop",
        quote: "O sucesso não é final, o fracasso não é fatal: é a coragem de continuar que conta.",
        author: "Winston Churchill"
    },
    {
        img: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?q=80&w=2070&auto=format&fit=crop",
        quote: "O trabalho em equipe faz o sonho funcionar.",
        author: "Michael Jordan"
    },
    {
        img: "https://images.unsplash.com/photo-1594736797933-d0cbc3dc5bdb?q=80&w=2070&auto=format&fit=crop",
        quote: "A excelência não é um ato, mas um hábito.",
        author: "Aristóteles"
    }
];

const TAB_LABELS: Record<string, string> = {
  dashboard: 'Visão Geral',
  team: 'Elenco',
  schedule: 'Agenda de treinos',
  championship: 'Tabela de Campeonato',
  'management-report': 'Relatório gerencial',
  table: 'Dados do Jogo',
  guide: 'Guia de Uso',
  general: 'Scout Coletivo',
  individual: 'Scout Individual',
  ranking: 'Ranking',
  physical: 'Monitoramento Fisiológico',
  'athletes-physio': 'Atletas',
  pse: 'PSE',
  psr: 'PSR',
  wellness: 'Bem-Estar Diário',
  assessment: 'Avaliação Física',
  academia: 'Musculação',
  settings: 'Configurações',
  admin: 'Painel Admin',
  'athlete-home': 'Hoje',
  'athlete-pse': 'PSE',
  'athlete-psr': 'PSR',
  'athlete-wellness': 'Bem-Estar',
  'athlete-profile': 'Meu perfil',
};

/** Recursos necessários por aba (carregamento sob demanda). Abas "Em breve" = [] para render instantâneo */
const TAB_REQUIRED_RESOURCES: Record<string, string[]> = {
  dashboard: ['players', 'matches', 'schedules', 'championshipMatches', 'championships'],
  team: ['players'],
  schedule: ['schedules'],
  championship: ['championshipMatches', 'competitions', 'championships', 'matches'],
  table: ['players', 'competitions', 'matches', 'championshipMatches', 'championships', 'schedules', 'teams'],
  guide: [],
  general: ['matches', 'players', 'championshipMatches'],
  individual: ['matches', 'players', 'timeControls'],
  ranking: ['players', 'matches'],
  physical: ['players', 'matches', 'schedules', 'championshipMatches'],
  'athletes-physio': ['players', 'assessments'],
  assessment: ['players', 'assessments'],
  video: ['matches', 'players'],
  pse: ['schedules', 'championshipMatches', 'players'],
  psr: ['schedules', 'championshipMatches', 'players'],
  wellness: ['players', 'schedules'],
  academia: ['schedules', 'players'],
  'management-report': ['players', 'matches', 'assessments', 'timeControls'],
  admin: [],
  settings: [],
};

const INITIAL_LOADED_RESOURCES: Record<string, boolean> = {
  players: false,
  matches: false,
  teams: false,
  schedules: false,
  competitions: false,
  championshipMatches: false,
  championships: false,
  assessments: false,
  statTargets: false,
  timeControls: false,
};

function normalizePathname(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.replace(/\/$/, '') || '/';
}

const GUIDE_PATH = '/guia-de-uso';

function isGuidePath(path?: string): boolean {
  const p = path ?? normalizePathname();
  return p === GUIDE_PATH;
}

function buildAppPath(
  activeTab: string,
  assistantOpen: boolean,
  guideSearch: string,
  whatsappReviewOpen = false,
): string {
  if (whatsappReviewOpen) return REVISAO_WHATSAPP_PATH;
  if (assistantOpen) return '/dashboard/assistente';
  if (activeTab === 'guide') {
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    return `${GUIDE_PATH}${guideSearch}${hash}`;
  }
  return '/dashboard';
}

/**
 * Match:
 *   /blog                -> pt-BR list
 *   /blog/<slug>         -> pt-BR post
 *   /blog/en             -> en list
 *   /blog/en/<slug>      -> en post
 *   /blog/es             -> es list
 *   /blog/es/<slug>      -> es post
 */
function matchBlogPath(p: string): { lang: BlogLang; slug: string | null } | null {
  const m = p.match(/^\/blog(?:\/(en|es))?(?:\/([^/]+))?$/);
  if (!m) return null;
  const langFromUrl = m[1];
  const maybeSlug = m[2];
  const lang: BlogLang = langFromUrl === 'en' ? 'en' : langFromUrl === 'es' ? 'es' : 'pt-BR';
  return { lang, slug: maybeSlug || null };
}

function isAssistantPath(path?: string): boolean {
  const p = path ?? normalizePathname();
  return p === '/dashboard/assistente';
}

function isWhatsAppReviewPath(path?: string): boolean {
  const p = path ?? normalizePathname();
  return p === REVISAO_WHATSAPP_PATH;
}

function matchAuthEmailPath(p: string): { kind: AuthEmailActionKind; token: string } | null {
  const m = p.match(/^\/login\/(reset-password|magic-link|verify-email)$/);
  if (!m || typeof window === 'undefined') return null;
  const token = new URLSearchParams(window.location.search).get('token') || '';
  return { kind: m[1] as AuthEmailActionKind, token };
}

function isLoginRelatedPath(p: string): boolean {
  return (
    p === '/login' ||
    p === '/registro' ||
    p === '/register' ||
    p === '/dashboard' ||
    isMatchAnalysisPath(p) ||
    p === GUIDE_PATH ||
    p === '/dashboard/assistente' ||
    p === REVISAO_WHATSAPP_PATH ||
    matchAuthEmailPath(p) != null
  );
}

/** Rotas do teste gratuito — ver docs/PLANO_MESTRE_TRIAL_30D.md */
const SIGNUP_PATHS = ['/criar-conta', '/cadastro', '/signup'];
const WELCOME_PATH = '/bem-vindo';

function isSignupPath(p: string): boolean {
  return SIGNUP_PATHS.includes(p);
}

function matchLegalPath(p: string): 'terms' | 'privacy' | null {
  if (p === '/termos' || p === '/termos-de-uso') return 'terms';
  if (p === '/privacidade' || p === '/politica-de-privacidade') return 'privacy';
  return null;
}

function isCalculatorPath(p: string): boolean {
  return p === '/calculadoras/jackson-pollock-7-dobras' || p === '/calculadora/jackson-pollock-7-dobras';
}

function isScoutVideoPath(p: string): boolean {
  return p === '/scout-21-video';
}

type AppRoute =
  | 'landing'
  | 'login'
  | 'app'
  | 'blog'
  | 'signup'
  | 'welcome'
  | 'legal'
  | 'calculator'
  | 'scoutVideo';

/** 1.º render alinhado à URL — evita cair na landing ao abrir /blog (SPA + Strict Mode). */
function getInitialRouteFromPath(): AppRoute {
  const p = normalizePathname();
  if (matchBlogPath(p)) return 'blog';
  if (matchLegalPath(p)) return 'legal';
  if (isSignupPath(p)) return 'signup';
  if (isCalculatorPath(p)) return 'calculator';
  if (isScoutVideoPath(p)) return 'scoutVideo';
  if (p === WELCOME_PATH) return 'welcome';
  if (isLoginRelatedPath(p)) {
    return 'login';
  }
  return 'landing';
}

function getInitialBlogSlugFromPath(): string | null {
  return matchBlogPath(normalizePathname())?.slug ?? null;
}

function getInitialBlogLangFromPath(): BlogLang {
  return matchBlogPath(normalizePathname())?.lang ?? 'pt-BR';
}

function blogPathFor(lang: BlogLang, slug?: string | null): string {
  const base = lang === 'pt-BR' ? '/blog' : `/blog/${lang}`;
  return slug ? `${base}/${slug}` : base;
}

export default function App() {
  // Route state: landing | login | app | blog | signup | welcome | legal
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(getInitialRouteFromPath);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy'>(
    () => matchLegalPath(normalizePathname()) ?? 'terms'
  );
  const [blogSlug, setBlogSlug] = useState<string | null>(getInitialBlogSlugFromPath);
  const [blogLang, setBlogLang] = useState<BlogLang>(getInitialBlogLangFromPath);
  
  // User Session (Not persisted for security in this demo, but could be)
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  /** Sai de /scout-realtime sem reload (Finalizar → dashboard na mesma árvore). */
  const [leftRealtime, setLeftRealtime] = useState(false);

  /** Cadeados / “Em breve” só para plano Essencial (ou fallback VITE_PLAN sem planName) */
  const essentialRestricted = useMemo(() => isEssentialPlanUser(currentUser), [currentUser]);
  /** Fisiologia: telas reais só Performance / admin */
  const performanceTier = useMemo(() => isPerformanceTierUser(currentUser), [currentUser]);
  const isAthleteUser = currentUser?.role === 'Atleta';

  /**
   * Estado do teste gratuito. Consultado no servidor porque a expiração é
   * calculada por data a cada requisição — um JWT emitido há 20 dias não sabe
   * que o teste já acabou. Ver docs/PLANO_MESTRE_TRIAL_30D.md (§2.2).
   */
  const {
    subscription: trialSubscription,
    onboarding,
    refresh: refreshSubscription,
    clearDemoData,
    isClearingDemo,
  } = useSubscription(Boolean(currentUser) && !isAthleteUser);

  const [athleteProfile, setAthleteProfile] = useState<Record<string, unknown> | null>(null);
  const [athletePortalLoading, setAthletePortalLoading] = useState(true);
  const [athletePortalError, setAthletePortalError] = useState('');
  const [athleteToday, setAthleteToday] = useState<AthleteTodayData | null>(null);

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window === 'undefined') return 'dashboard';
    if (matchIdFromAnalysisPath(window.location.pathname)) return 'table';
    if (window.location.pathname === '/dashboard' && peekReturnToGameList()) return 'table';
    return 'dashboard';
  });
  const [analysisMatchId, setAnalysisMatchId] = useState<string | null>(() => (
    typeof window === 'undefined' ? null : matchIdFromAnalysisPath(window.location.pathname)
  ));
  const [guideSearch, setGuideSearch] = useState(() => {
    if (typeof window === 'undefined') return '';
    return isGuidePath() ? window.location.search : '';
  });
  const [assistantOpen, setAssistantOpen] = useState(() => isAssistantPath());
  const [waReportRef, setWaReportRef] = useState(() => {
    if (typeof window === 'undefined' || !isWhatsAppReviewPath()) return '';
    return /^#relatorio(?:-([a-f0-9]{64}))?$/.test(window.location.hash) ? window.location.hash.slice(1) : '';
  });
  const [whatsappReviewOpen, setWhatsappReviewOpen] = useState(() => isWhatsAppReviewPath());
  const [scoutWindowOpen, setScoutWindowOpen] = useState(false); // true quando a janela Scout da Partida está aberta (para esconder a sidebar)
  const [sidebarOpen, setSidebarOpen] = useState(false); // drawer da sidebar em mobile
  const [sidebarRetracted, setSidebarRetracted] = useState(false); // desktop: true = recolhida, false = expandida (padrão expandida)
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  /** Blog público sem token: não bloquear 1.º paint com “Carregando…” */
  const [isInitializing, setIsInitializing] = useState(() => {
    if (typeof window === 'undefined') return true;
    const isBlog = matchBlogPath(normalizePathname()) != null;
    const hasToken = Boolean(localStorage.getItem('token'));
    if (isBlog && !hasToken) return false;
    return true;
  });

  // Persisted States - Inicializados vazios, serão carregados da API
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [assessments, setAssessments] = useState<PhysicalAssessment[]>([]);
  const [schedules, setSchedules] = useState<WeeklySchedule[]>([]);
  const [competitions, setCompetitions] = useState<string[]>([]);
  const [timeControls, setTimeControls] = useState<PlayerTimeControl[]>([]);
  const [championshipMatches, setChampionshipMatches] = useState<ChampionshipMatch[]>([]);
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  /** Rastreia quais recursos já foram carregados (evita recarregar ao trocar de aba) */
  const [loadedResources, setLoadedResources] = useState<Record<string, boolean>>(() => ({ ...INITIAL_LOADED_RESOURCES }));

  /** Se true, os dados do dashboard já foram disparados no init (evita duplicar no useEffect de currentUser) */
  const dashboardDataLoadStarted = useRef(false);
  
  // Stats Targets State
  const [statTargets, setStatTargets] = useState<StatTargets>({
      goals: 3,
      assists: 3,
      passesCorrect: 30,
      passesWrong: 5,
      shotsOn: 8,
      shotsOff: 5,
      tacklesPossession: 10,
      tacklesNoPossession: 10,
      tacklesCounter: 5,
      transitionError: 2
  });
  
  const config = SPORT_CONFIGS['futsal'];

  const normalizeResult = (result: MatchRecord['result'] | string | undefined) => {
    if (result === 'Vitória' || result === 'V') return 'V';
    if (result === 'Derrota' || result === 'D') return 'D';
    if (result === 'Empate' || result === 'E') return 'E';
    return undefined;
  };

  // Atualizar a cada minuto para o próximo jogo e a contagem regressiva
  const [liveNow, setLiveNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setLiveNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const overviewStats = useMemo(() => {
    const totals = matches.reduce(
      (acc, match) => {
        const normalizedResult = normalizeResult(match.result);
        acc.totalGames += 1;
        if (normalizedResult === 'V') acc.wins += 1;
        if (normalizedResult === 'D') acc.losses += 1;
        if (normalizedResult === 'E') acc.draws += 1;

        if (match.playerStats) {
          Object.entries(match.playerStats).forEach(([playerId, stats]) => {
            if (!stats) return;
            const goals = stats.goals || 0;
            if (goals <= 0) return;
            acc.goalsByPlayer.set(playerId, (acc.goalsByPlayer.get(playerId) || 0) + goals);
          });
        }

        return acc;
      },
      {
        totalGames: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        goalsByPlayer: new Map<string, number>()
      }
    );

    let topScorerId: string | null = null;
    let topScorerGoals = 0;
    totals.goalsByPlayer.forEach((goals, playerId) => {
      if (goals > topScorerGoals) {
        topScorerGoals = goals;
        topScorerId = playerId;
      }
    });

    const topScorerName =
      topScorerId ? players.find(player => player.id === topScorerId)?.name || 'Atleta' : '—';

    const now = liveNow;
    const year = now.getFullYear();
    const injuriesThisYear = players.reduce((acc, player) => {
      const injuries = player.injuryHistory || [];
      injuries.forEach(injury => {
        const dateValue =
          injury.startDate || injury.date || injury.endDate || injury.returnDate || injury.returnDateActual;
        if (!dateValue) return;
        const injuryDate = new Date(dateValue);
        if (!Number.isNaN(injuryDate.getTime()) && injuryDate.getFullYear() === year) {
          acc += 1;
        }
      });
      return acc;
    }, 0);

    const nextMatch = selectDashboardNextMatch(championshipMatches, matches, now);

    return {
      totalAthletes: players.length,
      totalGames: totals.totalGames,
      wins: totals.wins,
      losses: totals.losses,
      draws: totals.draws,
      topScorerName,
      topScorerGoals,
      injuriesThisYear,
      currentYear: year,
      nextMatch
    };
  }, [matches, players, championshipMatches, liveNow]);

  /** Só partidas encerradas entram nas abas de Scout / ranking / relatório gerencial */
  const matchesFinalizedForScout = useMemo(
    () => matches.filter(isMatchFinalizedForScout),
    [matches]
  );

  // Enriquecer matches com scoreTarget (meta de desarmes) do campo "META DE DESARMES" da tabela de campeonato
  const matchesWithScoreTarget = useMemo(() => {
    if (!championshipMatches?.length) return matchesFinalizedForScout;
    const byJogoId = new Map<string, ChampionshipMatch>();
    const byKey = new Map<string, ChampionshipMatch>();
    championshipMatches.forEach(cm => {
      if (cm.scoreTarget && cm.scoreTarget.trim() !== '') {
        if (cm.jogoId) byJogoId.set(cm.jogoId, cm);
        const k = `${cm.date}|${(cm.opponent || '').trim()}|${(cm.competition || '').trim()}`;
        if (!byKey.has(k)) byKey.set(k, cm);
      }
    });
    return matchesFinalizedForScout.map(m => {
      const cm = byJogoId.get(m.id) ?? byKey.get(`${m.date}|${(m.opponent || '').trim()}|${(m.competition || '').trim()}`);
      if (!cm?.scoreTarget) return m;
      return { ...m, scoreTarget: cm.scoreTarget };
    });
  }, [matchesFinalizedForScout, championshipMatches]);

  // Nome e escudo do time da aba Configurações (para card Próximo jogo na Visão Geral)
  const [overviewTeamSettings, setOverviewTeamSettings] = useState<{ teamName: string; teamShieldUrl: string }>({ teamName: '', teamShieldUrl: '' });
  useEffect(() => {
    if (activeTab !== 'dashboard') return;
    try {
      const raw = localStorage.getItem('scout21_settings_current_team');
      if (!raw) { setOverviewTeamSettings({ teamName: '', teamShieldUrl: '' }); return; }
      const d = JSON.parse(raw);
      setOverviewTeamSettings({ teamName: d.teamName || '', teamShieldUrl: d.shieldUrl || '' });
    } catch (_) {
      setOverviewTeamSettings({ teamName: '', teamShieldUrl: '' });
    }
  }, [activeTab]);

  // Próximo compromisso: o mais próximo entre próximo jogo e próximo treino (hoje/futuro)
  const nextCommitment = useMemo(() => {
    const now = liveNow;
    const todayStr = toLocalYmd(now);

    const candidates: { dateTime: Date; type: 'jogo' | 'treino'; label: string; competition?: string }[] = [];

    if (overviewStats.nextMatch) {
      const m = overviewStats.nextMatch;
      const [y, mo, d] = (m.date || '').split('-').map(Number);
      const [h = 0, min = 0] = (m.time || '00:00').split(':').map(Number);
      const dt = new Date(y, (mo || 1) - 1, d || 0, h, min);
      if (!Number.isNaN(dt.getTime()) && dt >= now) {
        candidates.push({
          dateTime: dt,
          type: 'jogo',
          label: `${m.team || 'Time'} x ${m.opponent || 'Adversário'}`,
          competition: m.competition
        });
      }
    }

    const activeSchedules = (schedules || []).filter(
      s => s && (s.isActive === true || s.isActive === 'TRUE' || s.isActive === 'true') && s.days && Array.isArray(s.days)
    );
    activeSchedules.forEach(s => {
      try {
        const flat = normalizeScheduleDays(s);
        flat.forEach(day => {
          const date = (day as { date?: string }).date || '';
          const time = (day as { time?: string }).time || '00:00';
          const activity = (day as { activity?: string }).activity || '';
          const dayKey = date.slice(0, 10);
          if (!dayKey || dayKey < todayStr) return;
          const [y, mo, d] = dayKey.split('-').map(Number);
          const [h = 0, m = 0] = time.split(':').map(Number);
          if (!y || !mo || !d) return;
          const dt = new Date(y, mo - 1, d, h || 0, m || 0);
          if (Number.isNaN(dt.getTime()) || dt < now) return;
          candidates.push({
            dateTime: dt,
            type: 'treino',
            label: activity || 'Treino'
          });
        });
      } catch (_) {}
    });

    candidates.sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
    const first = candidates[0];
    if (!first) return null;
    const diff = first.dateTime.getTime() - now.getTime();
    const within24h = diff > 0 && diff <= 24 * 60 * 60 * 1000;
    const hours = within24h ? Math.floor(diff / (1000 * 60 * 60)) : null;
    const minutes = within24h ? Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)) : null;
    const timeLabel = `${String(first.dateTime.getHours()).padStart(2, '0')}:${String(first.dateTime.getMinutes()).padStart(2, '0')}`;
    const activityDisplay = first.type === 'jogo' ? 'Jogo' : first.label;
    return { ...first, countdown: hours != null && minutes != null ? { hours, minutes } : null, activityDisplay, timeLabel };
  }, [overviewStats.nextMatch, schedules, liveNow]);

  // Contagens para alertas resumidos (lesões ativas, suspensos, pendurados)
  const dashboardAlertCounts = useMemo(() => {
    const injuredCount = players.filter(p => {
      if (!p.injuryHistory?.length) return false;
      return p.injuryHistory.some(inj => !(inj.returnDateActual || inj.endDate));
    }).length;

    let suspendedCount = 0;
    let penduradosCount = 0;
    const nextMatch = overviewStats.nextMatch;
    if (nextMatch?.competition && championships?.length) {
      const champ = championships.find(c => c.name === nextMatch.competition);
      if (champ?.suspensionRules) {
        const rules = champ.suspensionRules;
        const cards = getChampionshipCards(champ.id);
        players.forEach(p => {
          const status = getPlayerStatus(champ.id, p.id, rules);
          if (status.suspended) suspendedCount++;
          else if (status.pendurado) penduradosCount++;
        });
      }
    }
    return { injuredCount, suspendedCount, penduradosCount };
  }, [players, overviewStats.nextMatch, championships]);

  const activeAlertsForToday = useMemo(() => {
    const a: { kind: 'lesão' | 'suspenso' | 'pendurado'; count: number }[] = [];
    if (dashboardAlertCounts.injuredCount > 0) a.push({ kind: 'lesão', count: dashboardAlertCounts.injuredCount });
    if (dashboardAlertCounts.suspendedCount > 0) a.push({ kind: 'suspenso', count: dashboardAlertCounts.suspendedCount });
    if (dashboardAlertCounts.penduradosCount > 0) a.push({ kind: 'pendurado', count: dashboardAlertCounts.penduradosCount });
    return a;
  }, [dashboardAlertCounts.injuredCount, dashboardAlertCounts.suspendedCount, dashboardAlertCounts.penduradosCount]);

  // Foco do dia: observações da programação (aba Programação) para o dia de hoje
  const focusOfDay = useMemo(() => {
    const todayStr = toLocalYmd(liveNow);
    const activeSchedules = (schedules || []).filter(
      s => s && (s.isActive === true || s.isActive === 'TRUE' || s.isActive === 'true') && s.days && Array.isArray(s.days)
    );
    const notes: string[] = [];
    activeSchedules.forEach(s => {
      try {
        const flat = normalizeScheduleDays(s);
        flat.filter((d: { date?: string }) => d.date === todayStr).forEach((d: { notes?: string }) => {
          if (d.notes && String(d.notes).trim()) notes.push(String(d.notes).trim());
        });
      } catch (_) {}
    });
    if (notes.length > 0) return notes.join(' · ');
    if (nextCommitment?.type === 'jogo') {
      const opp = overviewStats.nextMatch?.opponent || 'próximo jogo';
      return `Preparação para ${opp}`;
    }
    if (nextCommitment?.type === 'treino') return nextCommitment.label || 'Treino';
    return 'Dia sem compromisso registrado';
  }, [nextCommitment, overviewStats.nextMatch, schedules, liveNow]);

  // Últimas 5 partidas salvas para o card Últimas partidas (bolinhas V/D/E)
  const lastMatchResults = useMemo((): ('V' | 'D' | 'E')[] => {
    const withResult = (matches || []).filter(m => m && isMatchFinalizedForScout(m) && m.teamStats && (m.result === 'V' || m.result === 'D' || m.result === 'E'));
    const sorted = [...withResult].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return sorted.slice(0, 5).map(m => m.result);
  }, [matches]);

  // Lesões com início nos últimos 7 dias (para tendência semanal)
  const injuriesLast7Days = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    let count = 0;
    players.forEach(p => {
      (p.injuryHistory || []).forEach(inj => {
        const dateValue = inj.startDate || inj.date;
        if (!dateValue) return;
        const d = new Date(dateValue);
        if (!Number.isNaN(d.getTime()) && d >= sevenDaysAgo && d <= now) count++;
      });
    });
    return count;
  }, [players]);

  const StatCard = ({ label, value, helper, highlight = false }: StatCardProps) => (
    <div className="rounded-lg border border-white/[0.08] bg-zinc-900/50 p-3 flex flex-col justify-center overflow-hidden min-w-0">
      <p className="text-[9px] uppercase tracking-[0.25em] text-zinc-500 font-medium truncate">{label}</p>
      <p className={`mt-1 text-base font-medium truncate ${highlight ? 'text-slate-400' : 'text-zinc-300'}`} title={String(value)}>
        {value}
      </p>
      {helper && <p className="mt-0.5 text-[11px] text-zinc-500">{helper}</p>}
    </div>
  );

  const formatMatchDate = (dateTime?: Date) => {
    if (!dateTime || Number.isNaN(dateTime.getTime())) return 'Sem data definida';
    const dateLabel = dateTime.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short'
    });
    const timeLabel = dateTime.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
    return `${dateLabel} • ${timeLabel}`;
  };

  // --- Funções de carregamento por recurso (sob demanda) ---
  const loadPlayers = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      localStorage.removeItem('scout21_players_local');
      const apiPlayers = await playersApi.getAll();
      setPlayers(apiPlayers);
      setLoadedResources(prev => ({ ...prev, players: true }));
    } catch (err) {
      console.error('❌ Erro ao carregar atletas:', err);
      setPlayers([]);
      setLoadedResources(prev => ({ ...prev, players: true }));
    }
  };

  const loadMatchesRef = useRef<() => Promise<void>>(async () => {});
  const loadChampionshipMatchesRef = useRef<() => Promise<void>>(async () => {});

  const loadMatches = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const matchesData = await matchesApi.getAll().catch(err => { console.error('❌ Erro ao carregar matches:', err); return []; });
      const validMatches = (matchesData as MatchRecord[]).filter(m => m && m.teamStats);
      const stashed = peekFinalizedMatch();
      setMatches(stashed ? replaceMatchInList(validMatches, stashed) : validMatches);
      setLoadedResources(prev => ({ ...prev, matches: true }));
    } catch {
      setMatches([]);
      setLoadedResources(prev => ({ ...prev, matches: true }));
    }
  };
  loadMatchesRef.current = loadMatches;

  const loadTeams = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const teamsData = await teamsApi.getAll().catch(err => { console.error('❌ Erro ao carregar teams:', err); return []; });
        setTeams(teamsData as Team[]);
      setLoadedResources(prev => ({ ...prev, teams: true }));
    } catch {
      setTeams([]);
      setLoadedResources(prev => ({ ...prev, teams: true }));
    }
  };

  const loadSchedules = async () => {
    try {
      // Cache local p/ render rápido
      const localSchedules = JSON.parse(localStorage.getItem('scout21_schedules_local') || '[]');
      if (localSchedules.length > 0) {
        setSchedules(localSchedules);
      }

      const token = localStorage.getItem('token');
      if (!token) {
        setLoadedResources(prev => ({ ...prev, schedules: true }));
        return;
      }

      const apiSchedules = await schedulesApi.getAll().catch(err => {
        console.error('❌ Erro ao carregar schedules da API:', err);
        return [] as WeeklySchedule[];
      });

      const validSchedules = (Array.isArray(apiSchedules) ? apiSchedules : [])
            .filter((s: WeeklySchedule) => s && s.id)
            .map((s: WeeklySchedule) => ({
              ...s,
              days: Array.isArray(s.days) ? s.days : (s.days ? [s.days] : []),
          isActive: s.isActive === true || (s.isActive as unknown) === 'TRUE' || (s.isActive as unknown) === 'true'
            }))
            .sort((a: WeeklySchedule, b: WeeklySchedule) => {
              if (a.isActive && !b.isActive) return -1;
              if (!a.isActive && b.isActive) return 1;
          return (b.createdAt || 0) - (a.createdAt || 0);
            });

          setSchedules(validSchedules);
      localStorage.setItem('scout21_schedules_local', JSON.stringify(validSchedules));
      setLoadedResources(prev => ({ ...prev, schedules: true }));
    } catch {
      setSchedules([]);
      setLoadedResources(prev => ({ ...prev, schedules: true }));
    }
  };

  const loadCompetitions = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const data = await competitionsApi.getAll().catch(err => { console.error('❌ Erro ao carregar competitions:', err); return []; });
      setCompetitions(Array.isArray(data) && data.length > 0 ? data : []);
      setLoadedResources(prev => ({ ...prev, competitions: true }));
    } catch {
      setCompetitions([]);
      setLoadedResources(prev => ({ ...prev, competitions: true }));
    }
  };

  const loadChampionshipMatches = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const data = await championshipMatchesApi.getAll().catch(err => { console.error('❌ Erro ao carregar championshipMatches:', err); return []; });
      setChampionshipMatches(Array.isArray(data) && data.length > 0 ? data : []);
      setLoadedResources(prev => ({ ...prev, championshipMatches: true }));
    } catch {
      setChampionshipMatches([]);
      setLoadedResources(prev => ({ ...prev, championshipMatches: true }));
    }
  };
  loadChampionshipMatchesRef.current = loadChampionshipMatches;

  const loadChampionships = async () => {
    try {
      // Cache rápido do localStorage
      const cached = JSON.parse(localStorage.getItem('championships') || '[]');
      if (cached.length > 0) setChampionships(cached);

      const token = localStorage.getItem('token');
      if (!token) {
        setLoadedResources(prev => ({ ...prev, championships: true }));
        return;
      }

      const apiData = await championshipsApi.getAll().catch(err => {
        console.error('❌ Erro ao carregar championships da API:', err);
        return [];
      });

      const result = Array.isArray(apiData) ? apiData : [];
      setChampionships(result);
      localStorage.setItem('championships', JSON.stringify(result));
      setLoadedResources(prev => ({ ...prev, championships: true }));
    } catch {
      setLoadedResources(prev => ({ ...prev, championships: true }));
    }
  };

  const loadAssessments = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const data = await assessmentsApi.getAll().catch(err => { console.error('❌ Erro ao carregar assessments:', err); return []; });
      setAssessments(data as PhysicalAssessment[]);
      setLoadedResources(prev => ({ ...prev, assessments: true }));
    } catch {
      setAssessments([]);
      setLoadedResources(prev => ({ ...prev, assessments: true }));
    }
  };

  const loadStatTargets = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const data = await statTargetsApi.getAll().catch(err => { console.error('❌ Erro ao carregar statTargets:', err); return []; });
      if (Array.isArray(data) && data.length > 0 && data[0]) setStatTargets(data[0] as StatTargets);
      setLoadedResources(prev => ({ ...prev, statTargets: true }));
    } catch {
      setLoadedResources(prev => ({ ...prev, statTargets: true }));
    }
  };

  const loadTimeControls = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setTimeControls([]);
        setLoadedResources(prev => ({ ...prev, timeControls: true }));
        return;
      }
      const data = await timeControlsApi.getAll().catch(() => []);
      setTimeControls(Array.isArray(data) ? data : []);
      setLoadedResources(prev => ({ ...prev, timeControls: true }));
    } catch {
      setTimeControls([]);
      setLoadedResources(prev => ({ ...prev, timeControls: true }));
    }
  };

  const loadResource = (resource: string): Promise<void> | void => {
    switch (resource) {
      case 'players': return loadPlayers();
      case 'matches': return loadMatches();
      case 'teams': return loadTeams();
      case 'schedules': return loadSchedules();
      case 'competitions': return loadCompetitions();
      case 'championshipMatches': return loadChampionshipMatches();
      case 'championships': return loadChampionships();
      case 'assessments': return loadAssessments();
      case 'statTargets': return loadStatTargets();
      case 'timeControls': return loadTimeControls();
      default: return undefined;
    }
  };

  const loadAthletePortalData = async () => {
    setAthletePortalLoading(true);
    setAthletePortalError('');
    try {
      const [profile, today] = await Promise.all([
        meApi.getProfile(),
        meApi.getWellnessToday(),
      ]);
      setAthleteProfile(profile);
      setAthleteToday(today as AthleteTodayData | null);
    } catch (e) {
      console.error('Erro ao carregar portal do atleta:', e);
      setAthletePortalError(userFacingError(e, 'Não foi possível carregar o portal do atleta. Tente novamente.'));
    } finally {
      setAthletePortalLoading(false);
    }
  };

  // Carregamento inicial: apenas dados do dashboard (ao fazer login) — staff
  useEffect(() => {
    if (!currentUser) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    if (currentUser.role === 'Atleta') {
      loadAthletePortalData();
      return;
    }
    if (dashboardDataLoadStarted.current) return;
    const loadDashboard = async () => {
      await Promise.all([
        loadPlayers(),
        loadMatches(),
        loadChampionshipMatches(),
      ]);
      loadSchedules();
      loadChampionships();
    };
    loadDashboard();
  }, [currentUser]);

  // Outra aba finalizou a coleta: a lista daqui ainda está velha.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== MATCHES_DIRTY_KEY) return;
      void loadMatchesRef.current();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Salvar como incompleta no ao vivo: abrir a lista de jogos, não a visão geral.
  useEffect(() => {
    if (isInitializing || !currentUser) return;
    if (!consumeOpenGameList()) return;
    if (currentUser.role === 'Atleta') return;
    if (activeTab !== 'table') setActiveTab('table');
    const resources = TAB_REQUIRED_RESOURCES.table ?? [];
    const missing = resources.filter((r) => !loadedResources[r]);
    if (missing.length === 0) return;
    setIsLoading(true);
    Promise.all(missing.map((r) => Promise.resolve(loadResource(r)))).then(() => setIsLoading(false));
  }, [isInitializing, currentUser]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== OPEN_GAME_LIST_KEY || event.newValue !== '1') return;
      try {
        localStorage.removeItem(OPEN_GAME_LIST_KEY);
      } catch {
        /* ignore */
      }
      setActiveTab('table');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Após Finalizar coleta (realtime): abrir Dados do Jogo para a Análise
  useEffect(() => {
    if (isInitializing || !currentUser || currentUser.role === 'Atleta') return;
    const pendingId = peekOpenMatchAnalysisId() || matchIdFromAnalysisPath(window.location.pathname);
    if (!pendingId) return;
    setAnalysisMatchId(pendingId);
    if (activeTab === 'table') return;
    setActiveTab('table');
    const stashed = peekFinalizedMatch();
    if (stashed) {
      setMatches((prev) => replaceMatchInList(prev, stashed));
      setLoadedResources((prev) => ({ ...prev, matches: true }));
    }
    const resources = TAB_REQUIRED_RESOURCES.table ?? [];
    const missing = resources.filter((r) => !loadedResources[r]);
    if (missing.length === 0) return;
    // Não prende a análise em "Carregando os jogos…" enquanto o restante da aba chega.
    void Promise.all(missing.map((r) => Promise.resolve(loadResource(r))));
  }, [isInitializing, currentUser, leftRealtime]);

  // Clean up old schedules (older than 30 days) when schedules have been loaded
  useEffect(() => {
    if (!loadedResources.schedules) return;
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    setSchedules(prev => {
        const validSchedules = prev.filter(s => {
            const created = s.createdAt || now; 
            return (now - created) < thirtyDaysInMs;
        });
        return validSchedules;
    });
  }, [loadedResources.schedules]);

  // Carousel Timer
  useEffect(() => {
    if (activeTab === 'dashboard') {
        const interval = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
        }, 10000); // 10 seconds
        return () => clearInterval(interval);
    }
  }, [activeTab]);

  // Reset sidebar drawer when viewport becomes desktop (>= md)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = () => { if (mq.matches) setSidebarOpen(false); };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Escape key closes sidebar drawer
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const USER_DATA_LOCALSTORAGE_KEYS = [
    'user',
    'scout21_schedules_local',
    'championships',
    'scout21_settings_current_team',
    'substitutionFrequency',
    'realtimeScoutData',
    OPEN_MATCH_ANALYSIS_KEY,
  ];

  const clearAllUserData = (includeToken = false) => {
    USER_DATA_LOCALSTORAGE_KEYS.forEach(key => localStorage.removeItem(key));
    clearLegacyWellnessLocalStorage();
    if (includeToken) localStorage.removeItem('token');
    setMatches([]);
    setPlayers([]);
    setAssessments([]);
    setSchedules([]);
    setCompetitions([]);
    setTimeControls([]);
    setChampionshipMatches([]);
    setChampionships([]);
    setTeams([]);
    setStatTargets({ goals: 3, assists: 3, passesCorrect: 30, passesWrong: 5, shotsOn: 8, shotsOff: 5, tacklesPossession: 10, tacklesNoPossession: 10, tacklesCounter: 5, transitionError: 2 });
    setOverviewTeamSettings({ teamName: '', teamShieldUrl: '' });
    setLoadedResources({ ...INITIAL_LOADED_RESOURCES });
    dashboardDataLoadStarted.current = false;
    setAthleteProfile(null);
    setAthleteToday(null);
  };

  const handleLogin = (user: User) => {
      clearAllUserData();
      setCurrentUser(user);
      try {
        localStorage.setItem('user', JSON.stringify(user));
      } catch {
        /* ignore */
      }
      setActiveTab(user.role === 'Atleta' ? 'athlete-home' : 'dashboard');
  };

  const handleTabChange = (tab: string) => {
      setAssistantOpen(false);
      setWhatsappReviewOpen(false);
      if (tab === 'guide') {
        setGuideSearch(isGuidePath() ? window.location.search : '');
      }
      setActiveTab(tab);
      if (tab !== 'table') setAnalysisMatchId(null);
      const resources = TAB_REQUIRED_RESOURCES[tab] ?? [];
      const missing = resources.filter(r => !loadedResources[r]);
      if (missing.length === 0) return;
      setIsLoading(true);
      Promise.all(missing.map(r => Promise.resolve(loadResource(r)))).then(() => setIsLoading(false));
  };

  const openAssistant = () => {
    setWhatsappReviewOpen(false);
    setAssistantOpen(true);
    window.history.pushState({}, '', '/dashboard/assistente');
    trackPageView('/dashboard/assistente');
    void loadTeams();
  };

  const closeAssistant = () => {
    setAssistantOpen(false);
    const nextUrl = buildAppPath(activeTab, false, guideSearch, false);
    window.history.pushState({}, '', nextUrl);
    trackPageView(nextUrl);
  };

  const openWhatsAppReview = () => {
    setAssistantOpen(false);
    setWhatsappReviewOpen(true);
    window.history.pushState({}, '', REVISAO_WHATSAPP_PATH);
    trackPageView(REVISAO_WHATSAPP_PATH);
  };

  const closeWhatsAppReview = () => {
    setWaReportRef("");
    setWhatsappReviewOpen(false);
    const nextUrl = buildAppPath(activeTab, false, guideSearch, false);
    window.history.pushState({}, '', nextUrl);
    trackPageView(nextUrl);
  };

  const handleUpdateUser = async (updatedData: Partial<User>) => {
      try {
          const token = localStorage.getItem('token');
          if (!token) {
              alert('Você precisa estar autenticado para atualizar o perfil.');
              return;
          }

          const { getApiUrl } = await import('./config');
          
          const response = await fetch(`${getApiUrl()}/auth/profile`, {
              method: 'PUT',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify(updatedData),
          });

          let result: { success?: boolean; data?: unknown; error?: string };
          try {
              result = await response.json();
          } catch {
              const text = await response.text().catch(() => '');
              if (response.ok) return;
              console.error('Erro ao atualizar perfil: resposta não é JSON', text?.slice(0, 200));
              alert('Erro ao atualizar perfil. O servidor retornou uma resposta inválida.');
              return;
          }

          if (result.success && result.data) {
              const d = result.data as {
                name?: string;
                email?: string;
                photoUrl?: string;
                role?: string;
                planName?: string;
                isPlatformAdmin?: boolean;
                teamDisplayName?: string;
                teamShieldUrl?: string;
              };
              if (currentUser) {
                  const updatedUser: User = {
                      ...currentUser,
                      name: d.name ?? currentUser.name,
                      email: d.email ?? currentUser.email,
                      photoUrl: d.photoUrl,
                      role: (d.role === 'TECNICO' ? 'Treinador' : d.role) ?? currentUser.role,
                      planName: (d.planName as SubscriptionPlanName | undefined) ?? currentUser.planName,
                      isPlatformAdmin:
                        d.isPlatformAdmin ??
                        (d.planName === 'ADMINISTRADOR') ??
                        currentUser.isPlatformAdmin,
                      teamDisplayName: d.teamDisplayName,
                      teamShieldUrl: d.teamShieldUrl,
                  };
                  setCurrentUser(updatedUser);
              }
              if (d.teamDisplayName != null || d.teamShieldUrl != null) {
                  try {
                      const cur = JSON.parse(localStorage.getItem('scout21_settings_current_team') || '{}');
                      localStorage.setItem('scout21_settings_current_team', JSON.stringify({
                          ...cur,
                          teamName: d.teamDisplayName ?? cur.teamName ?? '',
                          shieldUrl: d.teamShieldUrl ?? cur.shieldUrl ?? '',
                      }));
                      setOverviewTeamSettings(prev => ({
                          teamName: d.teamDisplayName ?? prev.teamName,
                          teamShieldUrl: d.teamShieldUrl ?? prev.teamShieldUrl,
                      }));
                  } catch (_) {}
              }
          } else {
              alert(result.error || 'Erro ao atualizar perfil. Tente novamente.');
          }
      } catch (error) {
          console.error('Erro ao atualizar perfil:', error);
          alert('Erro de conexão ao atualizar perfil. Verifique se o backend está rodando.');
      }
  };

  const handleDeleteMatch = async (matchId: string) => {
    try {
      await matchesApi.delete(matchId);
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      alert('Partida excluída com sucesso.');
    } catch (err) {
      console.error('Erro ao excluir partida:', err);
      alert('Não foi possível excluir a partida. Tente novamente.');
      }
  };

  const handleDeleteChampionshipMatch = async (championshipMatchId: string) => {
    try {
      const success = await championshipMatchesApi.delete(championshipMatchId);
      if (success) {
        setChampionshipMatches((prev) => prev.filter((m) => m.id !== championshipMatchId));
        alert('Partida programada removida da planilha.');
      }
    } catch (error) {
      console.error('Erro ao excluir partida da planilha:', error);
      alert('Não foi possível excluir a partida da planilha. Tente novamente.');
    }
  };

  const handleSaveMatch = async (
    newMatch: MatchRecord | LineupDraftRecord,
    options?: { source?: 'manual' | 'autosave'; saveAsIncomplete?: boolean; lineupDraft?: boolean }
  ): Promise<MatchRecord | undefined> => {
      const isAutosave = options?.source === 'autosave' || options?.lineupDraft === true;
      const saveAsIncomplete = options?.saveAsIncomplete === true;
      const lineupDraft = options?.lineupDraft === true;
      try {
        const hasSheet = 'teamStats' in newMatch && Boolean(newMatch.teamStats);
        if (!newMatch || (!lineupDraft && !hasSheet)) {
          console.error('❌ Erro: Match inválido ao salvar:', newMatch);
          if (!isAutosave) alert("Erro: Dados da partida incompletos. Verifique o console para mais detalhes.");
          return;
        }

        const { saved, operation } = await upsertMatchRecord(newMatch as MatchRecord);
        const isCreated = operation === 'created';
        
        if (saved) {
          const sentLog = 'postMatchEventLog' in newMatch ? newMatch.postMatchEventLog : undefined;
          const expectedLogLength = Array.isArray(sentLog) ? sentLog.length : 0;
          const verified = await verifyPostMatchEventLog(saved, expectedLogLength);
          const kept = verified.match;
          if (verified.status === 'unavailable') {
            warnIfEventLogUnverified(verified.status, kept, expectedLogLength, verified.reason);
          } else if (verified.status === 'shorter') {
            console.warn(
              `Fita confirmada com ${verified.serverLogLength ?? 0} lance(s); a coleta local tem ${expectedLogLength} e foi mantida.`,
              kept.id
            );
            if (kept.teamStats) {
              rememberMatchDetail(kept);
              setMatches((prev) => replaceMatchInList(prev, kept));
            }
            if (!isAutosave) return undefined;
          }
          // Devolver ao chamador (ex.: coleta) para fixar o mesmo id em memória — sem criar partidas novas a cada save
          // Atualizar cartões por campeonato (regras de suspensão) usando o payload enviado
          const competitionName = newMatch.competition || saved.competition;
          const statsSource = 'playerStats' in newMatch ? (newMatch.playerStats || saved.playerStats) : undefined;
          if (competitionName && statsSource) {
            try {
              const savedChampionships = championships;
              const championship = savedChampionships.find((c: any) => c.name === competitionName);
              if (championship?.id && championship?.suspensionRules) {
                const { updateCardsFromMatch } = await import('./utils/championshipCards');
                const playerStatsForCards: Record<string, { yellowCards?: number; redCards?: number }> = {};
                Object.entries(statsSource).forEach(([playerId, stats]: [string, any]) => {
                  playerStatsForCards[playerId] = {
                    yellowCards: stats.yellowCards ?? stats.cartoesAmarelos ?? 0,
                    redCards: stats.redCards ?? stats.cartoesVermelhos ?? 0,
                  };
                });
                updateCardsFromMatch(championship.id, playerStatsForCards, championship.suspensionRules);
              }
            } catch (e) {
              console.warn('Erro ao atualizar cartões do campeonato:', e);
            }
          }
          // Atualiza só a partida salva. A listagem não traz o log; recarregar getAll()
          // a cada autosave devolvia a fita de todas as partidas do tenant.
          if (kept.teamStats) {
            rememberMatchDetail(kept);
            setMatches((prev) => replaceMatchInList(prev, kept));
            if (!isAutosave) {
              if (saveAsIncomplete) {
                alert(saveLaterUi(newMatch.status).alert);
              } else if (newMatch.status === 'encerrado') {
                // Finalizar coleta: permanece em Dados do Jogo / análise (não vai para Scout Coletivo)
              } else {
                alert("Partida salva com sucesso! Os dados foram gravados no banco de dados.");
                if (isCreated) setActiveTab('general');
              }
            }
            return kept;
          } else {
            console.error('❌ Erro: Match salvo sem teamStats:', kept);
            if (!isAutosave) alert("Partida salva, mas com dados incompletos. Verifique o console.");
            return kept;
          }
        } else {
          console.error('❌ Erro: Resposta do salvamento foi null/undefined');
          if (!isAutosave) alert(SAVE_UNCONFIRMED_MESSAGE);
        }
        return undefined;
      } catch (error) {
        console.error('❌ Erro ao salvar partida:', error);
        if (isTrialExpiredSaveError(error)) {
          // O rascunho fica com quem chamou; o 402 não apaga o que já está no servidor.
          if (!isAutosave) throw error;
          return undefined;
        }
        if (isEmailNotVerifiedSaveError(error)) {
          if (!isAutosave) notifyEmailNotVerifiedMatchSave();
          return undefined;
        }
        if (isEmptyUnionEventLogError(error)) {
          // Não troca a lista nem a coleta local por uma fita vazia.
          throw error;
        }
        if (isUnconfirmedSaveError(error)) {
          const sentLog = 'postMatchEventLog' in newMatch ? newMatch.postMatchEventLog : undefined;
          const expectedLogLength = Array.isArray(sentLog) ? sentLog.length : 0;
          const id = newMatch.id != null ? String(newMatch.id).trim() : '';
          if (id && expectedLogLength > 0 && 'postMatchEventLog' in newMatch) {
            const verified = await verifyPostMatchEventLog({ ...newMatch, id }, expectedLogLength);
            if (verified.status === 'confirmed' && verified.match.teamStats) {
              rememberMatchDetail(verified.match);
              setMatches((prev) => replaceMatchInList(prev, verified.match));
              return verified.match;
            }
          }
          if (!isAutosave) alert(SAVE_UNCONFIRMED_MESSAGE);
          return undefined;
        }
        const msg = userFacingError(error, 'Não foi possível salvar a partida.');
        if (!isAutosave) {
          alert(`Erro ao salvar partida: ${msg}\n\nA coleta continua nesta tela e não foi apagada.`);
        }
        return undefined;
      }
  };

  const playerApiErrorMessage = (error: unknown, fallback: string) => userFacingError(error, fallback);

  const importPlayer = async (newPlayer: Player): Promise<Player> => {
    const saved = await playersApi.create(newPlayer);
    if (!saved) throw new Error('Não foi possível salvar o atleta no servidor.');
    setPlayers(prev => (prev.some(player => player.id === saved.id) ? prev : [...prev, saved]));
    return saved;
  };

  const handleAddPlayer = async (newPlayer: Player): Promise<boolean> => {
    try {
      const saved = await playersApi.create(newPlayer);
      if (!saved) {
        alert('Não foi possível salvar o atleta no servidor. Verifique sua conexão e tente novamente.');
        return false;
      }
      setPlayers(prev => [...prev, saved]);
      alert('Atleta cadastrado com sucesso!');
      return true;
    } catch (error) {
      const msg = playerApiErrorMessage(error, 'Não foi possível salvar o atleta no servidor. Os dados não foram gravados.');
      if (msg.includes('já cadastrado') || msg.includes('Email') || msg.includes('e-mail')) {
        alert(msg);
      } else {
        console.error('Erro ao criar atleta:', error);
        alert(msg);
      }
      return false;
    }
  };

  const handleUpdatePlayer = async (updatedPlayer: Player): Promise<boolean> => {
    try {
      const saved = await playersApi.update(updatedPlayer.id, updatedPlayer);
      if (!saved) {
        alert('Não foi possível atualizar o atleta no servidor. Os dados não foram gravados.');
        return false;
      }
      setPlayers(prev => prev.map(p => p.id === updatedPlayer.id ? saved : p));
      alert('Dados do atleta atualizados com sucesso!');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar atleta:', error);
      alert(playerApiErrorMessage(error, 'Erro ao atualizar atleta no servidor. Os dados não foram gravados.'));
      return false;
    }
  };

  const handleDeletePlayer = async (player: Player) => {
    try {
      await playersApi.delete(player.id);
      setPlayers(prev => prev.filter(p => p.id !== player.id));
      alert("Cadastro do atleta excluído com sucesso.");
    } catch (error) {
      console.error('Erro ao excluir atleta:', error);
      alert("Erro ao excluir atleta. Tente novamente.");
    }
  };

  const handleSaveAssessment = async (newAssessment: PhysicalAssessment) => {
      try {
        const saved = await assessmentsApi.create(newAssessment);
        if (saved) {
          setAssessments(prev => [...prev, saved]);
        }
      } catch (error) {
        console.error('Erro ao salvar avaliação:', error);
      }
  };

  const handleDeleteAssessment = async (id: string) => {
    try {
      const ok = await assessmentsApi.delete(id);
      if (ok) setAssessments(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      console.error('Erro ao excluir avaliação:', error);
    }
  };

  const handleAddTeam = async (newTeam: Omit<Team, 'id' | 'createdAt'>) => {
    try {
      const saved = await teamsApi.create(newTeam);
      if (saved) {
        setTeams(prev => [...prev, saved]);
        return saved;
      }
      return null;
    } catch (error) {
      console.error('Erro ao criar equipe:', error);
      return null;
    }
  };

  const handleUpdateTeam = async (updatedTeam: Team) => {
    try {
      const saved = await teamsApi.update(updatedTeam.id, updatedTeam);
      if (saved) {
        setTeams(prev => prev.map(t => t.id === updatedTeam.id ? saved : t));
        return saved;
      }
      return null;
    } catch (error) {
      console.error('Erro ao atualizar equipe:', error);
      return null;
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    try {
      const success = await teamsApi.delete(teamId);
      if (success) {
        setTeams(prev => prev.filter(t => t.id !== teamId));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erro ao deletar equipe:', error);
      return false;
    }
  };

  const SCHEDULES_LOCAL_KEY = 'scout21_schedules_local';

  const handleSaveSchedule = async (newSchedule: WeeklySchedule) => {
      try {
        // Garantir que days seja um array válido
        if (!newSchedule.days || !Array.isArray(newSchedule.days)) {
          alert('Erro: A programação não possui dias configurados.');
          return;
        }
        
        // Normalizar datas para formato YYYY-MM-DD (sem hora/timezone)
        const normalizeDate = (dateStr: string): string => {
          if (!dateStr) return dateStr;
          if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
          const datePart = dateStr.split('T')[0].split(' ')[0];
          if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return datePart;
          try {
            const date = new Date(dateStr);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          } catch {
            return dateStr;
          }
        };
        
        const normalizedSchedule = {
          ...newSchedule,
          startDate: normalizeDate(newSchedule.startDate),
          endDate: normalizeDate(newSchedule.endDate),
          createdAt: newSchedule.createdAt || Date.now()
        };
        
        const exists = schedules.find((s: WeeklySchedule) => s.id === normalizedSchedule.id);
        
        let saved: WeeklySchedule;
        if (exists) {
          saved = await schedulesApi.update(normalizedSchedule.id, normalizedSchedule);
          alert('Programação atualizada com sucesso!');
        } else {
          saved = await schedulesApi.create(normalizedSchedule);
          alert('Programação salva com sucesso!');
        }
        
        // Recarregar do backend para manter consistência
        await loadSchedules();
      } catch (error) {
        console.error('❌ Erro ao salvar programação:', error);
        alert('Erro ao salvar programação. Verifique o console para mais detalhes.');
      }
  };

  const handleDeleteSchedule = async (id: string) => {
      const schedule = schedules.find(s => s.id === id);
      if (!schedule) return;
      
      const confirmDelete = window.confirm(`Tem certeza que deseja deletar a programação "${schedule.title}"?\n\nEsta ação não pode ser desfeita.`);
      if (!confirmDelete) return;
      
      try {
        await schedulesApi.delete(id);
        await loadSchedules();
        alert('Programação deletada com sucesso!');
      } catch (error) {
        console.error('Erro ao deletar programação:', error);
        alert('Erro ao deletar programação. Tente novamente.');
      }
  };

  const handleToggleScheduleActive = async (id: string) => {
      try {
        const schedule = schedules.find(s => s.id === id);
        if (!schedule) return;
        
        const newActiveState = !schedule.isActive;
        // Desativar todas, ativar a selecionada
        for (const s of schedules) {
          if (s.id === id) {
            await schedulesApi.update(s.id, { ...s, isActive: newActiveState });
          } else if (s.isActive) {
            await schedulesApi.update(s.id, { ...s, isActive: false });
          }
        }
        await loadSchedules();
        
        if (newActiveState) {
          alert(`✅ Programação "${schedule.title}" marcada como ATIVA!\n\nEsta programação será considerada para exibir alertas na Visão Geral.`);
        } else {
          alert(`Programação "${schedule.title}" desativada.`);
        }
      } catch (error) {
        console.error('Erro ao atualizar programação:', error);
        alert('Erro ao atualizar programação. Tente novamente.');
      }
  };

  // Restaurar sessão ao carregar/atualizar: se houver token, buscar perfil e manter na plataforma.
  // Se restaurar com sucesso, não chamar setIsInitializing(false) aqui — loadData fará isso após carregar os dados (uma única tela de loading).
  useEffect(() => {
    let cancelled = false;
    let restored = false;
    const controller = new AbortController();
    const p = window.location.pathname.replace(/\/$/, '') || '/';
    if (isLocalQuadraPreview() || isLocalColetaPreview()) {
      setIsInitializing(false);
      return;
    }
    const blogMatch = matchBlogPath(p);
    const isBlogPath = blogMatch != null;
    const initialBlogSlug = blogMatch?.slug ?? null;
    const initialBlogLang: BlogLang = blogMatch?.lang ?? 'pt-BR';
    const token = localStorage.getItem('token');

    const setRouteFromPath = () => {
      if (isBlogPath) {
        setCurrentRoute('blog');
        setBlogSlug(initialBlogSlug);
        setBlogLang(initialBlogLang);
      } else if (matchLegalPath(p)) {
        setLegalDoc(matchLegalPath(p)!);
        setCurrentRoute('legal');
      } else if (isSignupPath(p)) setCurrentRoute('signup');
      else if (p === WELCOME_PATH) setCurrentRoute('welcome');
      else if (p === '/registro' || p === '/register') setCurrentRoute('signup');
      else if (p === '/login') setCurrentRoute('login');
      else if (p === '/dashboard/assistente') {
        setCurrentRoute('login');
        setAssistantOpen(true);
      } else if (p === REVISAO_WHATSAPP_PATH) {
        setCurrentRoute('login');
        setWhatsappReviewOpen(true);
      } else if (p === GUIDE_PATH) {
        setCurrentRoute('login');
      } else if (p === '/dashboard' || isMatchAnalysisPath(p)) setCurrentRoute('login');
      else if (isScoutVideoPath(p)) setCurrentRoute('scoutVideo');
      else if (p === '/' || p === '') setCurrentRoute('landing');
    };

    const continueWithCachedUser = (): boolean => {
      if (cancelled) return false;
      if (!localStorage.getItem('token')) return false;
      try {
        const raw = localStorage.getItem('user');
        if (!raw) return false;
        const cached = JSON.parse(raw) as User;
        if (!cached?.id) return false;
        setCurrentUser(cached);
        setCurrentRoute(p === WELCOME_PATH && cached.role !== 'Atleta' ? 'welcome' : 'app');
        setIsInitializing(false);
        restored = true;
        return true;
      } catch {
        return false;
      }
    };

    const run = async () => {
      if (!token) {
        setRouteFromPath();
        setIsInitializing(false);
        return;
      }
      dashboardDataLoadStarted.current = true;
      const earlyPendingId = peekOpenMatchAnalysisId();
      const earlyStash = peekFinalizedMatch();
      if (analysisHandoffReady(earlyPendingId, earlyStash) && earlyStash && continueWithCachedUser()) {
        // A análise abre com a sessão em cache. O perfil confirma em seguida.
        setMatches((prev) => replaceMatchInList(prev, earlyStash));
        setLoadedResources((prev) => ({ ...prev, matches: true }));
        setActiveTab('table');
        setCurrentRoute('app');
        void Promise.all([loadPlayers(), loadMatches(), loadChampionshipMatches()]).then(() => {
          loadSchedules();
          loadChampionships();
          loadCompetitions();
          loadTeams();
        });
      }
      try {
        const { getApiUrl } = await import('./config');
        const profileUrl = `${getApiUrl()}/auth/profile`;
        const fetchProfile = () =>
          fetch(profileUrl, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          });

        // Pós-Finalizar: /dashboard remonta e bate /auth/profile — retry evita logout flaky (Verify 5).
        const pendingAnalysis = Boolean(peekOpenMatchAnalysisId());
        const keepSession = shouldKeepSessionAfterFinalize() || pendingAnalysis;
        let response = await fetchProfile();
        if ((response.status === 401 || response.status === 403) && keepSession) {
          await new Promise((r) => setTimeout(r, 600));
          if (cancelled) return;
          response = await fetchProfile();
          if (response.status === 401 || response.status === 403) {
            await new Promise((r) => setTimeout(r, 1200));
            if (cancelled) return;
            response = await fetchProfile();
          }
        }

        let result: { success?: boolean; data?: Record<string, unknown> } = {};
        try {
          result = await response.json();
        } catch {
          result = {};
        }
        if (cancelled) return;
        if (result.success && result.data) {
          const u = result.data as {
            id: string;
            name: string;
            email: string;
            role: string;
            planName?: string;
            isPlatformAdmin?: boolean;
            photoUrl?: string;
            teamDisplayName?: string;
            teamShieldUrl?: string;
            linkedPlayerId?: string;
            jogadorId?: string;
            equipeId?: string;
          };
          const nextUser: User = {
            id: u.id,
            name: u.name,
            email: u.email,
            role:
              u.role === 'TECNICO'
                ? 'Treinador'
                : u.role === 'ATLETA'
                  ? 'Atleta'
                  : (u.role as User['role']),
            planName: u.planName as SubscriptionPlanName | undefined,
            isPlatformAdmin: u.isPlatformAdmin ?? (u.planName === 'ADMINISTRADOR'),
            photoUrl: u.photoUrl,
            teamDisplayName: u.teamDisplayName,
            teamShieldUrl: u.teamShieldUrl,
            linkedPlayerId: u.linkedPlayerId ?? u.jogadorId,
            jogadorId: u.jogadorId ?? u.linkedPlayerId,
            equipeId: u.equipeId,
          };
          try {
            localStorage.setItem('user', JSON.stringify(nextUser));
          } catch {
            /* ignore */
          }
          const isAthleteRestore = nextUser.role === 'Atleta';
          if (isBlogPath) {
            setCurrentUser(nextUser);
            if (u.teamDisplayName != null || u.teamShieldUrl != null) {
              try {
                const cur = JSON.parse(localStorage.getItem('scout21_settings_current_team') || '{}');
                const teamName = u.teamDisplayName ?? cur.teamName ?? '';
                const shieldUrl = u.teamShieldUrl ?? cur.shieldUrl ?? '';
                localStorage.setItem('scout21_settings_current_team', JSON.stringify({ ...cur, teamName, shieldUrl }));
                setOverviewTeamSettings({ teamName, teamShieldUrl: shieldUrl });
              } catch (_) {}
            }
            setCurrentRoute('blog');
            setBlogSlug(initialBlogSlug);
            setBlogLang(initialBlogLang);
            setIsInitializing(false);
            restored = true;
            if (!isAthleteRestore) {
              void Promise.all([loadPlayers(), loadMatches(), loadChampionshipMatches()]).then(() => {
                loadSchedules();
                loadChampionships();
              });
            }
            return;
          }
          if (!isAthleteRestore) {
            const pendingId = peekOpenMatchAnalysisId();
            const stashed = peekFinalizedMatch();
            if (analysisHandoffReady(pendingId, stashed) && stashed) {
              // A análise abre com a partida guardada. A lista inteira segue em segundo plano.
              setMatches((prev) => replaceMatchInList(prev, stashed));
              setLoadedResources((prev) => ({ ...prev, matches: true, players: prev.players }));
              setActiveTab('table');
              void Promise.all([loadPlayers(), loadMatches(), loadChampionshipMatches()]).then(() => {
                loadSchedules();
                loadChampionships();
                loadCompetitions();
                loadTeams();
              });
            } else {
              await Promise.all([
                loadPlayers(),
                loadMatches(),
                loadChampionshipMatches(),
              ]);
              if (cancelled) return;
              loadSchedules();
              loadChampionships();
            }
          }
          setCurrentUser(nextUser);
          if (p === GUIDE_PATH) {
            setGuideSearch(window.location.search);
            setActiveTab('guide');
          } else if (isAthleteRestore) {
            setActiveTab('athlete-home');
          }
          if (u.teamDisplayName != null || u.teamShieldUrl != null) {
            try {
              const cur = JSON.parse(localStorage.getItem('scout21_settings_current_team') || '{}');
              const teamName = u.teamDisplayName ?? cur.teamName ?? '';
              const shieldUrl = u.teamShieldUrl ?? cur.shieldUrl ?? '';
              localStorage.setItem('scout21_settings_current_team', JSON.stringify({ ...cur, teamName, shieldUrl }));
              setOverviewTeamSettings({ teamName, teamShieldUrl: shieldUrl });
            } catch (_) {}
          }
          setCurrentRoute(p === WELCOME_PATH && !isAthleteRestore ? 'welcome' : 'app');
          if (p === '/dashboard/assistente') setAssistantOpen(true);
          const analysisId = matchIdFromAnalysisPath(p);
          if (analysisId) {
            setAnalysisMatchId(analysisId);
            setActiveTab('table');
          }
          if (p === REVISAO_WHATSAPP_PATH) setWhatsappReviewOpen(true);
          setIsInitializing(false);
          restored = true;
        } else if (
          shouldClearSessionToken({ type: 'http', status: response.status }, { cancelled })
        ) {
          // Grace pós-Finalizar: o retry acima absorve 401 instável. Só 401 confirmado
          // limpa o token — nunca 5xx, 403, rede ou abort.
          if (cancelled) return;
          clearAllUserData(true);
          setRouteFromPath();
        } else {
          if (cancelled) return;
          if (!continueWithCachedUser()) setRouteFromPath();
        }
      } catch (error) {
        if (cancelled) return;
        const failure = isAbortError(error)
          ? ({ type: 'abort' } as const)
          : ({ type: 'network' } as const);
        if (shouldClearSessionToken(failure, { cancelled })) {
          clearAllUserData(true);
        }
        if (!continueWithCachedUser()) setRouteFromPath();
      } finally {
        if (!cancelled && !restored) setIsInitializing(false);
      }
    };
    run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // Update URL when route changes (skip while initializing to avoid overwriting the current URL before session restore)
  // Nunca alterar a URL quando estiver em /scout-realtime: a aba deve permanecer nessa URL e não ir para /dashboard
  useEffect(() => {
    if (isInitializing) return;
    // O preview local não é rota da landing. Sem este retorno o efeito grava `/`
    // e o reload abre a home.
    if (isLocalQuadraPreview() || isLocalColetaPreview()) return;
    if (window.location.pathname === '/scout-realtime') return;
    if (currentRoute === 'blog') {
      const blogUrl = blogPathFor(blogLang, blogSlug);
      window.history.pushState({}, '', blogUrl);
      trackPageView(blogUrl);
      return;
    }
    if (currentRoute === 'signup') {
      window.history.pushState({}, '', '/criar-conta');
      applyRouteMeta({
        title: 'Criar conta — Teste grátis de 30 dias | SCOUT 21 PRO',
        description:
          'Crie sua conta no SCOUT21 e teste a plataforma completa por 30 dias. Sem cartão de crédito, sem Pix, sem cobrança automática.',
        path: '/criar-conta',
        lang: 'pt-BR',
        image: '/og-cover.jpg',
      });
      trackPageView('/criar-conta');
      return;
    }
    if (currentRoute === 'welcome') {
      window.history.pushState({}, '', WELCOME_PATH);
      trackPageView(WELCOME_PATH);
      return;
    }
    if (currentRoute === 'legal') {
      const legalUrl = legalDoc === 'terms' ? '/termos' : '/privacidade';
      window.history.pushState({}, '', legalUrl);
      trackPageView(legalUrl);
      return;
    }
    if (currentRoute === 'calculator') {
      window.history.pushState({}, '', '/calculadoras/jackson-pollock-7-dobras');
      trackPageView('/calculadoras/jackson-pollock-7-dobras');
      return;
    }
    if (currentRoute === 'scoutVideo') {
      window.history.pushState({}, '', '/scout-21-video');
      trackPageView('/scout-21-video');
      return;
    }
    if (currentRoute === 'login') {
      window.history.pushState({}, '', '/login');
      trackPageView('/login');
    } else if (currentRoute === 'landing') {
      window.history.pushState({}, '', '/');
      applyRouteMeta({
        title: 'SCOUT 21 PRO — Gestão e Performance para Futsal',
        description:
          'Plataforma brasileira de gestão e performance para futsal: scout, fisiologia, calendário e relatórios.',
        path: '/',
        lang: 'pt-BR',
        image: '/og-cover.jpg',
        alternates: [
          { hreflang: 'pt-BR', path: '/' },
          { hreflang: 'en', path: '/blog/en' },
          { hreflang: 'es', path: '/blog/es' },
        ],
      });
      trackPageView('/');
    } else if (currentRoute === 'app') {
      const appUrl = analysisMatchId && activeTab === 'table' && !assistantOpen && !whatsappReviewOpen
        ? matchAnalysisPath(analysisMatchId)
        : buildAppPath(activeTab, assistantOpen, guideSearch, whatsappReviewOpen);
      const currentUrl = `${window.location.pathname.replace(/\/$/, '') || '/'}${window.location.search}`;
      const targetUrl = appUrl.replace(/\/(?=\?|$)/, '') || '/';
      // A mesma rota não pode ganhar outra entrada: senão Voltar fica na análise.
      if (currentUrl !== targetUrl) window.history.pushState({}, '', appUrl);
      trackPageView(appUrl);
    }
  }, [currentRoute, isInitializing, blogSlug, blogLang, activeTab, assistantOpen, whatsappReviewOpen, guideSearch, analysisMatchId]);

  // Voltar/avançar no browser: sincronizar blog com a URL
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.replace(/\/$/, '') || '/';
      const m = matchBlogPath(path);
      if (m) {
        setCurrentRoute('blog');
        setBlogLang(m.lang);
        setBlogSlug(m.slug);
        return;
      }
      if (path === '/dashboard/assistente') {
        setWhatsappReviewOpen(false);
        setAssistantOpen(true);
        setCurrentRoute(currentUser ? 'app' : 'login');
        setBlogSlug(null);
        return;
      }
      if (path === REVISAO_WHATSAPP_PATH) {
        setAssistantOpen(false);
        setWhatsappReviewOpen(true);
        setCurrentRoute(currentUser ? 'app' : 'login');
        setBlogSlug(null);
        return;
      }
      const legal = matchLegalPath(path);
      if (legal) {
        setLegalDoc(legal);
        setCurrentRoute('legal');
        setBlogSlug(null);
        return;
      }
      if (isSignupPath(path) || path === '/registro' || path === '/register') {
        setAssistantOpen(false);
        setWhatsappReviewOpen(false);
        setCurrentRoute('signup');
        setBlogSlug(null);
        return;
      }
      if (isCalculatorPath(path)) {
        setCurrentRoute('calculator');
        setBlogSlug(null);
        return;
      }
      if (isScoutVideoPath(path)) {
        setCurrentRoute('scoutVideo');
        setBlogSlug(null);
        return;
      }
      if (path === WELCOME_PATH) {
        setCurrentRoute(currentUser ? 'welcome' : 'login');
        setBlogSlug(null);
        return;
      }
      if (path === GUIDE_PATH) {
        setAssistantOpen(false);
        setWhatsappReviewOpen(false);
        setGuideSearch(window.location.search);
        setActiveTab('guide');
        setCurrentRoute(currentUser ? 'app' : 'login');
        setBlogSlug(null);
        return;
      }
      const analysisId = matchIdFromAnalysisPath(path);
      if (analysisId) {
        setAssistantOpen(false);
        setWhatsappReviewOpen(false);
        setAnalysisMatchId(analysisId);
        setActiveTab('table');
        setCurrentRoute(currentUser ? 'app' : 'login');
        setBlogSlug(null);
        return;
      }
      if (path === '/dashboard') {
        setAnalysisMatchId(null);
        setAssistantOpen(false);
        setWhatsappReviewOpen(false);
        // Voltar da análise abre a lista de jogos, não a preparação da coleta encerrada.
        if (peekReturnToGameList()) setActiveTab('table');
        setCurrentRoute(currentUser ? 'app' : 'login');
        setBlogSlug(null);
        return;
      }
      if (path === '/login' || matchAuthEmailPath(path)) {
        setAssistantOpen(false);
        setWhatsappReviewOpen(false);
        setCurrentRoute('login');
        setBlogSlug(null);
      } else if (path === '/' || path === '') {
        setCurrentRoute('landing');
        setBlogSlug(null);
      }
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      if (window.location.pathname !== '/dashboard' || !peekReturnToGameList()) return;
      setAnalysisMatchId(null);
      setActiveTab('table');
      setCurrentRoute(currentUser ? 'app' : 'login');
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [currentUser]);

  // Redirecionar para login se estiver na rota 'app' mas não tiver usuário
  useEffect(() => {
    if (currentRoute !== 'app' || currentUser) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setCurrentRoute('login');
      return;
    }
    try {
      const raw = localStorage.getItem('user');
      if (!raw) return;
      const cached = JSON.parse(raw) as User;
      if (cached?.id) setCurrentUser(cached);
    } catch {
      /* token permanece — JSON inválido não desloga */
    }
  }, [currentRoute, currentUser]);

  useEffect(() => {
    if (isAthleteUser && whatsappReviewOpen) setWhatsappReviewOpen(false);
  }, [isAthleteUser, whatsappReviewOpen]);

  // Handle login with route change
  const handleLoginWithRoute = (user: User) => {
    handleLogin(user);
    if (isGuidePath()) {
      setGuideSearch(window.location.search);
      setActiveTab('guide');
    }
    setCurrentRoute('app');
    if (isAssistantPath()) setAssistantOpen(true);
    if (isWhatsAppReviewPath()) setWhatsappReviewOpen(true);
  };

  // Mostrar loading enquanto inicializa (ANTES das verificações de rota para evitar flash da landing page)
  if (isLocalQuadraPreview()) {
    return <QuadraScoutPreview />;
  }

  if (isLocalColetaPreview()) {
    return <ColetaMobilePreview />;
  }

  if (isInitializing) {
    return <AppInitSkeleton />;
  }

  const handoffRealtimeToDashboard = () => {
    const openGameList = consumeOpenGameList();
    const analysisId = peekOpenMatchAnalysisId();
    const openAnalysis = Boolean(analysisId);
    if (analysisId) setAnalysisMatchId(analysisId);
    const next = onSoftNavigateDashboard(
      {
        pathname: window.location.pathname,
        currentRoute,
        leftRealtime,
        activeTab,
      },
      { openGameList, openAnalysis, analysisMatchId: analysisId }
    );
    // Troca /scout-realtime pela análise. Voltar sai da partida, sem reabrir a coleta encerrada.
    if (window.location.pathname === '/scout-realtime') window.history.replaceState({}, '', next.pathname);
    else window.history.pushState({}, '', next.pathname);
    try {
      if (!currentUser && localStorage.getItem('token')) {
        const raw = localStorage.getItem('user');
        if (raw) {
          const cached = JSON.parse(raw) as User;
          if (cached?.id) setCurrentUser(cached);
        }
      }
    } catch {
      /* ignore */
    }
    const justFinalized = peekFinalizedMatch();
    if (justFinalized) {
      setMatches((prev) => replaceMatchInList(prev, justFinalized));
    }
    void loadMatchesRef.current();
    void loadChampionshipMatchesRef.current();
    setAssistantOpen(false);
    setWhatsappReviewOpen(false);
    setLeftRealtime(next.leftRealtime);
    setCurrentRoute('app');
    setActiveTab(next.activeTab);
  };

  // Tempo real dedicado para a coleta autenticada.
  if (window.location.pathname === '/scout-realtime' && !leftRealtime) {
    return <RealtimeScoutPage onSoftNavigateDashboard={handoffRealtimeToDashboard} />;
  }

  // Blog público (sem exigir login)
  if (currentRoute === 'blog') {
    return (
      <BlogPage
        slug={blogSlug}
        lang={blogLang}
        currentUser={currentUser}
        onHome={() => {
          setBlogSlug(null);
          setCurrentRoute('landing');
          window.history.pushState({}, '', '/');
        }}
        onLogin={() => {
          track('cta_login_click', { from: 'blog' });
          setBlogSlug(null);
          setCurrentRoute('login');
          window.history.pushState({}, '', '/login');
        }}
        onOpenPost={(s, lang) => {
          const next = s || null;
          const nextLang = (lang ?? blogLang) as BlogLang;
          setBlogSlug(next);
          setBlogLang(nextLang);
          setCurrentRoute('blog');
          window.history.pushState({}, '', blogPathFor(nextLang, next));
        }}
        onChangeLang={(lang) => {
          setBlogLang(lang);
          setBlogSlug(null);
          setCurrentRoute('blog');
          window.history.pushState({}, '', blogPathFor(lang));
        }}
        onGoToDashboard={() => {
          setCurrentRoute('app');
          window.history.pushState({}, '', '/dashboard');
        }}
      />
    );
  }

  // Páginas legais — públicas, acessíveis sem sessão (exigência do aceite no cadastro)
  if (currentRoute === 'legal') {
    return (
      <LegalPage
        document={legalDoc}
        onBack={() => setCurrentRoute(currentUser ? 'app' : 'landing')}
      />
    );
  }

  // Cadastro público — porta de entrada do teste de 30 dias
  if (currentRoute === 'signup') {
    return (
      <SignUp
        onSignedUp={(user) => {
          setCurrentUser(user);
          // Vai direto ao wizard: o dashboard vazio é o que mata a ativação.
          setCurrentRoute('welcome');
        }}
        onGoToLogin={() => setCurrentRoute('login')}
        onBackToHome={() => setCurrentRoute('landing')}
      />
    );
  }

  // Wizard de primeiro acesso
  if (currentRoute === 'welcome') {
    if (!currentUser) {
      setCurrentRoute('login');
      return null;
    }
    return (
      <WelcomeWizard
        user={currentUser}
        existingJerseyNumbers={players
          .map((player) => player.jerseyNumber)
          .filter((jersey): jersey is number => typeof jersey === 'number' && Number.isFinite(jersey))}
        onSkip={() => {
          setActiveTab('dashboard');
          setCurrentRoute('app');
          window.history.pushState({}, '', '/dashboard');
        }}
        onFinish={() => {
          setActiveTab('dashboard');
          setCurrentRoute('app');
          window.history.pushState({}, '', '/dashboard');
        }}
      />
    );
  }

  if (currentRoute === 'calculator') {
    return (
      <Suspense fallback={<AppInitSkeleton message="Carregando calculadora…" />}>
        <JacksonPollock7Page />
      </Suspense>
    );
  }

  if (currentRoute === 'scoutVideo') {
    return (
      <Suspense fallback={<AppInitSkeleton message="Carregando planos…" />}>
        <ScoutVideoUpgradePage />
      </Suspense>
    );
  }

  // Mostrar landing page
  if (currentRoute === 'landing') {
    return (
      <Suspense fallback={<AppInitSkeleton message="Carregando página…" />}>
        <LandingPage
          onGetStarted={() => setCurrentRoute('signup')}
          onGoToLogin={() => setCurrentRoute('login')}
          onGoToSignup={() => setCurrentRoute('signup')}
          onGoToCalculator={() => {
            setCurrentRoute('calculator');
            window.history.pushState({}, '', '/calculadoras/jackson-pollock-7-dobras');
          }}
        />
      </Suspense>
    );
  }

  if (currentRoute === 'login') {
    const authEmail = matchAuthEmailPath(normalizePathname());
    if (authEmail) {
      return (
        <AuthEmailAction
          kind={authEmail.kind}
          token={authEmail.token}
          onLogin={handleLoginWithRoute}
          onBackToLogin={() => {
            window.location.assign('/login');
          }}
        />
      );
    }

    return (
      <Login
        onLogin={handleLoginWithRoute}
        onBackToHome={() => setCurrentRoute('landing')}
        onSwitchToRegister={() => setCurrentRoute('signup')}
      />
    );
  }

  // Se estiver na rota 'app' mas não tiver usuário, mostrar loading
  if (currentRoute === 'app' && !currentUser) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-400">Redirecionando...</p>
        </div>
      </div>
    );
  }

  // Handlers para Settings
  const handleUpdateTargets = async (targets: StatTargets) => {
    try {
      const existing = await statTargetsApi.getAll();
      const targetId = existing.length > 0 ? existing[0].id || 'default' : 'default';
      
      await statTargetsApi.update(targetId, targets);
      setStatTargets(targets);
    } catch (error) {
      console.error('Erro ao atualizar metas:', error);
      setStatTargets(targets); // Atualizar localmente mesmo com erro
    }
  };

  const renderContent = () => {
    if (activeTab === 'guide') {
      return (
        <TabBackgroundWrapper>
          <UsageGuidePage onBackToDashboard={() => handleTabChange('dashboard')} />
        </TabBackgroundWrapper>
      );
    }

    if (isAthleteUser) {
      if (athletePortalLoading && !athleteProfile) {
        return <LoadingMessage activeTab={activeTab} />;
      }
      if (athletePortalError && !athleteProfile) {
        return (
          <div className="mx-auto max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-10 text-center">
            <p className="text-sm font-bold text-zinc-200">Não foi possível abrir o portal</p>
            <p className="mt-2 text-sm text-zinc-400">{athletePortalError}</p>
            <button
              type="button"
              onClick={() => { void loadAthletePortalData(); }}
              className="mt-5 min-h-[44px] rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-bold uppercase text-black"
            >
              Tentar de novo
            </button>
          </div>
        );
      }
      switch (activeTab) {
        case 'athlete-home':
          return (
            <AthleteHome
              profileName={String(athleteProfile?.name || currentUser?.name || '')}
              equipeName={athleteProfile?.equipeName as string | undefined}
              today={athleteToday}
              onNavigate={handleTabChange}
            />
          );
        case 'athlete-pse':
          return (
            <AthletePseForm
              today={athleteToday}
              equipeId={(athleteToday?.equipeId ?? currentUser?.equipeId) as string | undefined}
              onSaved={loadAthletePortalData}
            />
          );
        case 'athlete-psr':
          return (
            <AthletePsrForm
              today={athleteToday}
              equipeId={(athleteToday?.equipeId ?? currentUser?.equipeId) as string | undefined}
              onSaved={loadAthletePortalData}
            />
          );
        case 'athlete-wellness':
          return (
            <AthleteWellnessForm
              equipeId={(athleteToday?.equipeId ?? currentUser?.equipeId) as string | undefined}
              defaultDate={athleteToday?.date}
              onSaved={loadAthletePortalData}
            />
          );
        case 'athlete-profile':
          return <AthleteProfile profile={athleteProfile} onUpdated={loadAthletePortalData} />;
        default:
          return (
            <AthleteHome
              profileName={String(athleteProfile?.name || currentUser?.name || '')}
              equipeName={athleteProfile?.equipeName as string | undefined}
              today={athleteToday}
              onNavigate={handleTabChange}
            />
          );
      }
    }

    switch (activeTab) {
      case 'team':
        return (
          <TabBackgroundWrapper>
            <TeamManagement 
              players={players} 
              onAddPlayer={handleAddPlayer}
              onImportPlayer={importPlayer}
              onUpdatePlayer={handleUpdatePlayer}
              onDeletePlayer={handleDeletePlayer}
              config={config}
              isFreePlan={essentialRestricted}
            />
          </TabBackgroundWrapper>
        );
      case 'ranking': 
        return (
          <TabBackgroundWrapper>
            <StatsRanking
              players={players}
              matches={matchesFinalizedForScout}
              competitionOptions={[
                ...championships.map((c) => c.name),
                ...championshipMatches.map((m) => m.competition),
              ]}
            />
          </TabBackgroundWrapper>
        ); 
      case 'quarteto':
        return (
          <TabBackgroundWrapper>
            <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
          </TabBackgroundWrapper>
        );
      case 'general':
        return <GeneralScout config={config} matches={matchesWithScoreTarget} players={players} isFreePlan={essentialRestricted} />; 
      case 'individual':
        return (
          <TabBackgroundWrapper>
            <EmBreve featureName="Scout Individual" onGoDashboard={() => handleTabChange('dashboard')} />
          </TabBackgroundWrapper>
        );
      case 'physical':
        return (
          <TabBackgroundWrapper>
            {performanceTier ? (
              <PhysicalScout
                matches={matches}
                players={players}
                schedules={schedules}
                championshipMatches={championshipMatches}
              />
            ) : (
              <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
            )}
          </TabBackgroundWrapper>
        );
      case 'assessment':
        return (
          <TabBackgroundWrapper>
            {performanceTier ? (
              <PhysicalAssessmentTab
                players={players}
                assessments={assessments}
                onSaveAssessment={handleSaveAssessment}
                onDeleteAssessment={handleDeleteAssessment}
              />
            ) : (
              <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
            )}
          </TabBackgroundWrapper>
        );
      case 'video':
        return (
          <TabBackgroundWrapper>
            <VideoScout config={config} matches={matchesFinalizedForScout} players={players} />
          </TabBackgroundWrapper>
        );
      case 'schedule': // New Case
        return (
          <TabBackgroundWrapper>
            <Schedule 
              schedules={schedules} 
              onSaveSchedule={handleSaveSchedule} 
              onDeleteSchedule={handleDeleteSchedule}
              onToggleActive={handleToggleScheduleActive}
              onCreateScoutMatch={() => handleTabChange('championship')}
            />
          </TabBackgroundWrapper>
        );
      case 'championship':
        return (
          <TabBackgroundWrapper>
            <ChampionshipTable
            isFreePlan={essentialRestricted}
            matches={championshipMatches}
            competitions={competitions}
            championships={championships}
            allMatches={matches}
            onSaveChampionship={async (championship) => {
              try {
                let saved;
                const existing = championships.find(c => c.id === championship.id);
                if (existing) {
                  saved = await championshipsApi.update(championship.id, championship);
                } else {
                  saved = await championshipsApi.create(championship);
                }
                await loadChampionships();
              } catch (err) {
                console.error('Erro ao salvar campeonato:', err);
                // Fallback: atualizar localmente
              setChampionships(prev => {
                const updated = prev.filter(c => c.id !== championship.id);
                updated.push(championship);
                return updated;
              });
              }
            }}
            onSave={async (match) => {
              try {
                if (match.id && championshipMatches.find(m => m.id === match.id)) {
                  const updated = await championshipMatchesApi.update(match.id, match);
                  if (updated) {
                    setChampionshipMatches(prev => prev.map(m => m.id === match.id ? updated : m));
                    return true;
                  }
                  return false;
                }
                const saved = await championshipMatchesApi.create(match);
                if (saved) {
                  setChampionshipMatches(prev => [...prev, saved]);
                  return true;
                }
                return false;
              } catch (error) {
                console.error('Erro ao salvar partida do campeonato:', error);
                if (isTrialExpiredSaveError(error)) {
                  // O formulário só é limpo depois de `true`; o aviso fica na própria tela.
                  return TRIAL_EXPIRED_SAVE_RESULT;
                } else if (isEmailNotVerifiedSaveError(error)) {
                  notifyEmailNotVerifiedMatchSave();
                } else {
                  alert('Erro ao salvar partida. Verifique o console.');
                }
                return false;
              }
            }}
            onDelete={async (id) => {
              try {
                const success = await championshipMatchesApi.delete(id);
                if (success) {
                  setChampionshipMatches(prev => prev.filter(m => m.id !== id));
                }
              } catch (error) {
                console.error('Erro ao deletar partida do campeonato:', error);
                alert('Erro ao deletar partida. Verifique o console.');
              }
            }}
            onUseForInput={(match) => {
              delete (window as any).selectedChampionshipMatch;
              stashOpenPrep(championshipPrepOpenRequest(match, matches, championshipMatches));
              setActiveTab('table');
            }}
            onRefresh={async () => {
              try {
                const data = await championshipMatchesApi.getAll();
                setChampionshipMatches(data);
                alert(`Dados recarregados! ${data.length} partida(s) encontrada(s).`);
              } catch (error) {
                console.error('❌ Erro ao recarregar dados:', error);
                alert('Erro ao recarregar dados. Verifique o console para mais detalhes.');
              }
            }}
            />
          </TabBackgroundWrapper>
        );
      case 'table':
        return (
          <TabBackgroundWrapper>
            <ScoutTable 
          onSave={handleSaveMatch} 
          players={players} 
          competitions={Array.from(new Set([...championships.map(c => c.name), ...competitions]))} 
          matches={matches}
          initialData={(window as any).selectedChampionshipMatch}
          onInitialDataUsed={() => {
            delete (window as any).selectedChampionshipMatch;
          }}
          championshipMatches={championshipMatches}
          schedules={schedules}
          teams={teams}
          championships={championships}
          isFreePlan={essentialRestricted}
          currentUser={currentUser}
          onScoutWindowOpenChange={setScoutWindowOpen}
          routeAnalysisMatchId={analysisMatchId}
          onAnalysisRouteChange={setAnalysisMatchId}
          onPostMatchOpenChange={(open) => setSidebarRetracted(open)}
          onDeleteMatch={handleDeleteMatch}
          onDeleteChampionshipMatch={handleDeleteChampionshipMatch}
            />
          </TabBackgroundWrapper>
        );
      case 'pse':
        return (
          <TabBackgroundWrapper>
            {performanceTier ? (
              <PseTab schedules={schedules} championshipMatches={championshipMatches} matches={matches} players={players} />
            ) : (
              <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
            )}
          </TabBackgroundWrapper>
        );
      case 'psr':
        return (
          <TabBackgroundWrapper>
            {performanceTier ? (
              <PsrTab schedules={schedules} championshipMatches={championshipMatches} matches={matches} players={players} />
            ) : (
              <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
            )}
          </TabBackgroundWrapper>
        );
      case 'athletes-physio':
        return (
          <TabBackgroundWrapper>
            <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
          </TabBackgroundWrapper>
        );
      case 'wellness':
        return (
          <TabBackgroundWrapper>
            {performanceTier ? (
              <WellnessTab players={players} schedules={schedules} championshipMatches={championshipMatches} />
            ) : (
              <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
            )}
          </TabBackgroundWrapper>
        );
      case 'academia':
        return (
          <TabBackgroundWrapper>
            <EmBreve onGoDashboard={() => handleTabChange('dashboard')} />
          </TabBackgroundWrapper>
        );
      case 'management-report':
        if (essentialRestricted) {
          return (
            <TabBackgroundWrapper>
              <EmBreve featureName="Relatório gerencial" onGoDashboard={() => handleTabChange('dashboard')} />
            </TabBackgroundWrapper>
          );
        }
        return (
          <TabBackgroundWrapper>
            <ManagementReport
              players={players}
              matches={matchesFinalizedForScout}
              assessments={assessments}
              timeControls={timeControls}
            />
          </TabBackgroundWrapper>
        );
      case 'admin':
        return (
          <TabBackgroundWrapper>
            <AdminHub currentUser={currentUser} />
          </TabBackgroundWrapper>
        );
      case 'settings':
        return (
          <TabBackgroundWrapper>
            <Settings 
              currentUser={currentUser} 
              onUpdateUser={handleUpdateUser}
            />
          </TabBackgroundWrapper>
        );
      case 'dashboard':
      default: {
        const nextCommitmentForToday: import('./components/DashboardTodayBlock').NextCommitmentInfo = nextCommitment
          ? {
              type: nextCommitment.type,
              label: nextCommitment.label,
              competition: nextCommitment.competition,
              countdown: nextCommitment.countdown,
            }
          : null;

        return (
          <div className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-4 sm:p-6 md:p-8 shadow-sm animate-fade-in overflow-x-hidden">
            <div className="flex flex-col gap-6 sm:gap-8">
              <header className="border-b border-zinc-800 pb-4 shrink-0">
                <span className="text-[10px] uppercase tracking-[0.35em] text-zinc-400 font-medium">Visão geral</span>
                <h1
                  className="mt-1 text-xl md:text-2xl text-white uppercase font-black italic"
                  style={{ fontFamily: "'Arial Black', Arial, sans-serif", letterSpacing: '1px', color: '#FFFFFF' }}
                >
                  CENTRAL DE INFORMAÇÕES
                </h1>
                <p className="text-zinc-400 text-sm mt-1">O que o time precisa ver antes do próximo jogo.</p>
              </header>

              <section className="shrink-0">
                <button
                  type="button"
                  onClick={openAssistant}
                  className="w-full text-left rounded-xl border border-[#00f0ff]/40 bg-[#00f0ff]/10 p-4 sm:p-5 hover:bg-[#00f0ff]/15 transition-colors focus:outline-none focus:ring-2 focus:ring-[#00f0ff]/50 min-h-[44px]"
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 w-11 h-11 rounded-xl bg-[#00f0ff]/20 flex items-center justify-center">
                      <MessageCircle size={22} className="text-[#00f0ff]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-white">Acessar Assistente Scout21</p>
                      <p className="text-sm text-zinc-400 mt-1">
                        Chat com jogos, elenco, adversários e YouTube Scout PRO
                      </p>
                    </div>
                  </div>
                </button>
              </section>

              {/* 1. Próxima Partida - início da visão geral */}
              <FirstMatchOnboarding
                hasTeam={Boolean(overviewTeamSettings.teamName.trim())}
                playerCount={players.length}
                matchCount={Math.max(matches.length, championshipMatches.length)}
                collectionStarted={matches.some((match) => match.status === 'em_andamento' || match.status === 'encerrado' || (match.postMatchEventCount ?? 0) > 0)}
                onOpenSettings={() => handleTabChange('settings')}
                onOpenSquad={() => handleTabChange('team')}
                onCreateFirstMatch={() => {
                  handleTabChange('dashboard');
                  window.setTimeout(() => {
                    document.querySelector('[data-testid="dashboard-new-game-open"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                  }, 50);
                }}
                onPrepareCollection={() => {
                  const next = overviewStats.nextMatch;
                  if (next?.id) {
                    stashOpenPrep(championshipPrepOpenRequest(next, matches, championshipMatches));
                    handleTabChange('table');
                    return;
                  }
                  handleTabChange('table');
                }}
              />

              <DashboardNewGame
                onSave={async (game) => {
                  try {
                    const saved = await championshipMatchesApi.create({
                      date: game.date,
                      time: game.time,
                      opponent: game.opponent,
                      competition: 'Amistoso',
                      location: 'Mandante',
                    });
                    if (!saved) return false;
                    setChampionshipMatches((prev) => [...prev, saved]);
                    return true;
                  } catch (error) {
                    console.error('Erro ao salvar jogo pelo painel:', error);
                    return false;
                  }
                }}
              />

              <section className="shrink-0">
                <DashboardNextGameCard
                  nextMatch={overviewStats.nextMatch}
                  championships={championships}
                  players={players}
                  teamName={overviewTeamSettings.teamName}
                  teamShieldUrl={overviewTeamSettings.teamShieldUrl}
                  onPrepare={overviewStats.nextMatch?.id ? () => {
                    const next = overviewStats.nextMatch;
                    if (!next?.id) return;
                    stashOpenPrep(championshipPrepOpenRequest(next, matches, championshipMatches));
                    handleTabChange('table');
                  } : undefined}
                  onCreate={() => {
                    document.querySelector('[data-testid="dashboard-new-game-open"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                  }}
                />
              </section>

              {/* 2. Bloco Status operacional do dia */}
              <section className="shrink-0">
              <DashboardTodayBlock
                nextCommitment={nextCommitmentForToday}
                focusOfDay={focusOfDay}
                activeAlerts={activeAlertsForToday}
                  lastMatchResults={lastMatchResults}
                />
              </section>

              {/* 3. Elenco disponível */}
              <section className="shrink-0">
                  <DashboardSquadAvailability
                    players={players}
                    nextMatch={overviewStats.nextMatch}
                    championships={championships}
                  isFreePlan={essentialRestricted}
                />
              </section>

              {/* 4. Indicadores gerais */}
              <section className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0" aria-label="Indicadores gerais">
                <StatCard label="Atletas" value={overviewStats.totalAthletes} helper={overviewStats.totalAthletes > 0 ? 'Cadastros' : '—'} />
                <StatCard label="Jogos" value={overviewStats.totalGames} helper="" highlight={overviewStats.totalGames > 0} />
                <StatCard label="Artilheiro" value={overviewStats.topScorerName} helper={overviewStats.topScorerGoals > 0 ? `${overviewStats.topScorerGoals} gols` : '—'} />
                <StatCard label="Lesões no ano" value={essentialRestricted ? '—' : overviewStats.injuriesThisYear} helper={essentialRestricted ? 'Plano Essencial' : String(overviewStats.currentYear)} />
              </section>

            </div>
          </div>
        );
      }
    }
  };

  // Se não estiver na rota 'app', renderizar sem Sidebar
  if (currentRoute !== 'app') {
    // Landing ou login - já renderizado acima
    return null; // Os returns acima já cobrem esses casos
  }

  // Assistente web — tela cheia (sem sidebar)
  if (currentRoute === 'app' && currentUser && assistantOpen) {
    return <AssistantChatPage onBack={closeAssistant} teams={teams} />;
  }

  // Revisão do scout vindo do WhatsApp — tela cheia, só staff
  if (currentRoute === 'app' && currentUser && whatsappReviewOpen && !isAthleteUser) {
    if (waReportRef) return <WaMatchReport key={currentUser.id} hint={waReportRef.slice(10)} onBack={closeWhatsAppReview} />;
    return <WhatsAppReviewPage onBack={closeWhatsAppReview} />;
  }

  // Rota 'app' - renderizar com Sidebar (escondida quando a janela Scout da Partida está aberta)
  return (
    <div className="platform-font flex min-h-screen bg-black text-zinc-100 min-w-0">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[80] focus:bg-[#00f0ff] focus:text-black focus:px-3 focus:py-2 focus:rounded-lg focus:font-semibold"
      >
        Ir para o conteúdo
      </a>
      {!scoutWindowOpen && (
        <>
          {/* Backdrop do drawer (apenas mobile) */}
          {sidebarOpen && (
            <button
              type="button"
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Fechar menu"
            />
          )}
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={handleTabChange} 
          onOpenAssistant={openAssistant}
          assistantActive={assistantOpen}
          onOpenWhatsAppReview={isAthleteUser ? undefined : openWhatsAppReview}
          whatsappReviewActive={whatsappReviewOpen}
          onOpenScoutVideo={isAthleteUser ? undefined : () => {
            setAssistantOpen(false);
            setWhatsappReviewOpen(false);
            setCurrentRoute('scoutVideo');
          }}
          onLogout={() => {
              clearAllUserData(true);
            setCurrentUser(null);
            setCurrentRoute('landing');
          }}
          currentUser={currentUser}
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            onNavigate={() => setSidebarOpen(false)}
            retracted={sidebarRetracted}
            onToggleRetract={() => setSidebarRetracted((r) => !r)}
            isFreePlan={essentialRestricted}
            fisiologiaUnlocked={performanceTier}
          />
        </>
      )}
      <main id="conteudo-principal" tabIndex={-1} className={`flex-1 flex flex-col overflow-y-auto h-screen scroll-smooth print:ml-0 print:p-0 min-w-0 ${scoutWindowOpen ? 'ml-0' : sidebarRetracted ? 'ml-0 md:ml-16' : 'ml-0 md:ml-64'}`}>
        {!scoutWindowOpen && (
          <header className="md:hidden shrink-0 flex items-center gap-3 px-4 py-3 bg-black border-b border-zinc-900">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#00f0ff] focus:ring-offset-2 focus:ring-offset-black"
              aria-label="Abrir menu"
              aria-expanded={sidebarOpen}
            >
              <Menu size={24} />
            </button>
            <span className="font-bold text-white truncate text-sm uppercase tracking-wider flex-1 min-w-0">
              {TAB_LABELS[activeTab] ?? activeTab}
            </span>
            <button
              type="button"
              onClick={openAssistant}
              className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#00f0ff] hover:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00f0ff]/50"
              aria-label="Abrir assistente"
            >
              <MessageCircle size={22} />
            </button>
            <a
              href="/blog"
              className="shrink-0 text-xs font-bold uppercase tracking-wider text-[#00f0ff] hover:text-white py-2 px-1"
            >
              Blog
            </a>
          </header>
        )}
        {/* Estado do teste gratuito — só para staff; atletas herdam o acesso do técnico. */}
        {!isAthleteUser && trialSubscription && (
          <TrialBanner
            subscription={trialSubscription}
            emailVerified={!trialSubscription.emailVerificationOverdue || Boolean(onboarding?.emailVerified)}
            onRefresh={refreshSubscription}
          />
        )}
        <div className="flex-1 p-4 sm:p-6 min-w-0 print:p-0 overflow-x-hidden">
        {!isAthleteUser && activeTab === 'dashboard' && onboarding && !isLoading && (
          <OnboardingChecklist
            onboarding={onboarding}
            onNavigate={(stepId) => {
              if (stepId === 'roster') handleTabChange('team');
              else if (stepId === 'match') handleTabChange('table');
            }}
            onClearDemo={clearDemoData}
            isClearingDemo={isClearingDemo}
            onResendVerification={authApi.resendVerification}
          />
        )}
        {(() => {
          const pendingAnalysis = Boolean(peekOpenMatchAnalysisId());
          const matchesReady = Boolean(loadedResources.matches || matches.length > 0);
          const analysisReady = pendingAnalysis && activeTab === 'table' && matchesReady;
          // A lista e a análise abrem com as partidas. Competições, agenda e equipes seguem em segundo plano.
          const tableReady = activeTab === 'table' && matchesReady;
          const waitingTab = (TAB_REQUIRED_RESOURCES[activeTab] ?? []).some((resource) => !loadedResources[resource]);
          if (analysisReady || tableReady) return renderContent();
          if (isLoading || waitingTab) return <LoadingMessage activeTab={activeTab} />;
          return renderContent();
        })()}
        </div>
      </main>
    </div>
  );
}
