import { rememberFinalizedMatch } from './finalizedMatchNav';
import { matchAnalysisPath } from './matchAnalysisRoute';
import { markKeepSessionAfterFinalize, stashOpenMatchAnalysis } from './openMatchAnalysis';
import { hasExplicitScoutStart, markExplicitScoutStart } from './prepReopen';
import { performFinalizeNavigation, type FinalizeNavigationDeps } from './sessionRestore';

/**
 * Estado de rota da App. `leftRealtime` + `currentRoute: 'app'` tira o scout
 * da árvore e mostra o dashboard, sem reload.
 */
export interface SoftDashboardRoute {
  pathname: string;
  currentRoute: string;
  leftRealtime: boolean;
  activeTab: string;
}

export type LiveScoutScreen = 'dashboard' | 'scout' | 'calendar' | 'login';

/**
 * Navegação real do App (mesma função que `handoffRealtimeToDashboard` aplica).
 * Lista de jogos e análise pós-finalizar abrem a aba da tabela; sair volta à visão geral.
 */
export function onSoftNavigateDashboard(
  _route: SoftDashboardRoute,
  intent: { openGameList?: boolean; openAnalysis?: boolean; analysisMatchId?: string | null } = {}
): SoftDashboardRoute {
  const analysisId = String(intent.analysisMatchId || '').trim();
  const showCalendar = Boolean(intent.openGameList || intent.openAnalysis || analysisId);
  return {
    pathname: intent.openAnalysis && analysisId ? matchAnalysisPath(analysisId) : '/dashboard',
    currentRoute: 'app',
    leftRealtime: true,
    activeTab: showCalendar ? 'table' : 'dashboard',
  };
}

/** O que a árvore do App mostra depois da saída. pushState sozinho continua em `scout`. */
export function screenAfterLiveScoutExit(route: SoftDashboardRoute): LiveScoutScreen {
  const path = route.pathname.replace(/\/$/, '') || '/';
  if (!route.leftRealtime && path === '/scout-realtime') return 'scout';
  if (route.currentRoute === 'login') return 'login';
  if (route.leftRealtime && route.currentRoute === 'app' && (path === '/dashboard' || path.startsWith('/dashboard/partida/'))) {
    return route.activeTab === 'table' ? 'calendar' : 'dashboard';
  }
  return 'scout';
}

/**
 * Saída da coleta ao vivo. Com `onSoftNavigateDashboard`, o App troca a rota.
 * Sem ele, último recurso é `assign('/dashboard')` — nunca só `pushState`.
 * explicitStart e clockSnapshot são guardados antes desse assign.
 */
export function exitLiveScoutToDashboard<T>(
  deps: Pick<FinalizeNavigationDeps, 'hasLiveOpener' | 'close' | 'pushState' | 'assign'> & {
    onSoftNavigateDashboard?: () => void;
    keepSession?: () => void;
    clockSnapshot?: T | null;
  }
): ReturnType<typeof performFinalizeNavigation> {
  retainScoutProgressOnLeave(deps.clockSnapshot);
  (deps.keepSession ?? markKeepSessionAfterFinalize)();
  return performFinalizeNavigation({
    hasLiveOpener: deps.hasLiveOpener,
    pushState: deps.pushState,
    assign: deps.assign,
    close: deps.close,
    softRoute: deps.onSoftNavigateDashboard,
  });
}

/** Sair da coleta (voltar/lista) não apaga explicitStart nem clockSnapshot. */
export function shouldClearExplicitStartOnLeave(): boolean {
  return false;
}

/** Finalizar também guarda explicitStart e clockSnapshot. A partida encerrada não volta à Preparação. */
export function shouldClearExplicitStartOnFinalize(): boolean {
  return false;
}

/**
 * Finalizar na mesma aba: guarda análise, sessão, início e relógio, e troca a rota.
 * Não chama clearExplicitScoutStart. Sem router, assign('/dashboard') depois do retain.
 */
export function finalizeLiveScoutToDashboard<T>(
  deps: Pick<FinalizeNavigationDeps, 'hasLiveOpener' | 'close' | 'pushState' | 'assign'> & {
    matchId: string;
    onSoftNavigateDashboard?: () => void;
    keepSession?: () => void;
    clockSnapshot?: T | null;
  }
): ReturnType<typeof performFinalizeNavigation> {
  stashOpenMatchAnalysis(deps.matchId);
  rememberFinalizedMatch(deps.matchId);
  return exitLiveScoutToDashboard({
    ...deps,
    assign: (url) => deps.assign(url === '/dashboard' ? matchAnalysisPath(deps.matchId) : url),
  });
}

/**
 * Guarda a intenção de início e o relógio já persistido. Não apaga a marca
 * nem devolve a partida para a Preparação.
 */
export function retainScoutProgressOnLeave<T>(
  clockSnapshot: T | null | undefined
): { explicitStart: boolean; clockSnapshot: T | null } {
  const explicitStart = hasExplicitScoutStart();
  if (explicitStart && !shouldClearExplicitStartOnLeave()) {
    markExplicitScoutStart();
  }
  return { explicitStart, clockSnapshot: clockSnapshot ?? null };
}
