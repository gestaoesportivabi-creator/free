import { describe, expect, it } from 'vitest';
import {
  exitLiveScoutToDashboard,
  finalizeLiveScoutToDashboard,
  onSoftNavigateDashboard,
  retainScoutProgressOnLeave,
  screenAfterLiveScoutExit,
  shouldClearExplicitStartOnFinalize,
  shouldClearExplicitStartOnLeave,
  type SoftDashboardRoute,
} from './liveScoutExit';
import {
  OPEN_MATCH_ANALYSIS_KEY,
  peekOpenMatchAnalysisId,
  shouldKeepSessionAfterFinalize,
} from './openMatchAnalysis';
import {
  hasExplicitScoutStart,
  markExplicitScoutStart,
  OPEN_PREP_KEY,
  peekOpenPrep,
  REALTIME_FRESH_KEY,
  shouldReturnUnconfirmedRealtimeToPrep,
} from './prepReopen';

function storageMock(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
}

const squad = ['2', '7', '8', '9', '10'];

describe('saída da coleta ao vivo (P0 Verify 5)', () => {
  it('missing-router faz assign e guarda explicitStart e clockSnapshot', () => {
    const previousLocal = globalThis.localStorage;
    const previousSession = globalThis.sessionStorage;
    globalThis.localStorage = storageMock();
    globalThis.sessionStorage = storageMock();
    const clockSnapshot = {
      state: 'PAUSADO' as const,
      currentTimeSeconds: 455,
      period: '1T' as const,
      isRunning: false,
      firstHalfLocked: false,
    };
    const match = {
      status: 'disponivel' as const,
      postMatchEventCount: 0,
      teamStats: { goals: 0, passesCorrect: 0 },
      playerStats: {},
      lineup: {
        players: [] as string[],
        selectedPlayerIds: squad,
        clockSnapshot,
      },
    };
    try {
      markExplicitScoutStart();
      let pushed: string | null = null;
      let assigned: string | null = null;
      const route: SoftDashboardRoute = {
        pathname: '/scout-realtime',
        currentRoute: 'app',
        leftRealtime: false,
        activeTab: 'dashboard',
      };
      const kind = exitLiveScoutToDashboard({
        hasLiveOpener: false,
        pushState: (url) => {
          pushed = url;
        },
        assign: (url) => {
          assigned = url;
        },
        close: () => {},
        clockSnapshot,
      });
      expect(kind).toBe('missing-router');
      expect(pushed).toBeNull();
      expect(assigned).toBe('/dashboard');
      expect(screenAfterLiveScoutExit(route)).toBe('scout');
      expect(hasExplicitScoutStart()).toBe(true);
      expect(sessionStorage.getItem(REALTIME_FRESH_KEY)).toBe('1');
      expect(clockSnapshot.currentTimeSeconds).toBe(455);
      expect(peekOpenPrep()).toBeNull();
      expect(localStorage.getItem(OPEN_PREP_KEY)).toBeNull();
      expect(shouldReturnUnconfirmedRealtimeToPrep(match, true)).toBe(false);
    } finally {
      globalThis.localStorage = previousLocal;
      globalThis.sessionStorage = previousSession;
    }
  });

  it('com onSoftNavigateDashboard troca a rota da App e não dá assign', () => {
    let assigned: string | null = null;
    let route: SoftDashboardRoute = {
      pathname: '/scout-realtime',
      currentRoute: 'app',
      leftRealtime: false,
      activeTab: 'dashboard',
    };
    const kind = exitLiveScoutToDashboard({
      hasLiveOpener: false,
      pushState: () => {},
      assign: (url) => {
        assigned = url;
      },
      close: () => {},
      onSoftNavigateDashboard: () => {
        route = onSoftNavigateDashboard(route);
      },
      keepSession: () => {},
    });
    expect(kind).toBe('soft');
    expect(route).toEqual({
      pathname: '/dashboard',
      currentRoute: 'app',
      leftRealtime: true,
      activeTab: 'dashboard',
    });
    expect(screenAfterLiveScoutExit(route)).toBe('dashboard');
    expect(assigned).toBeNull();
  });

  it('sai do scout, mostra o dashboard e guarda explicitStart e clockSnapshot', () => {
    const previousLocal = globalThis.localStorage;
    const previousSession = globalThis.sessionStorage;
    globalThis.localStorage = storageMock();
    globalThis.sessionStorage = storageMock();
    const clockSnapshot = {
      state: 'PAUSADO' as const,
      currentTimeSeconds: 455,
      period: '1T' as const,
      isRunning: false,
      firstHalfLocked: false,
    };
    const match = {
      status: 'disponivel' as const,
      postMatchEventCount: 0,
      teamStats: { goals: 0, passesCorrect: 0 },
      playerStats: {},
      lineup: {
        players: [] as string[],
        selectedPlayerIds: squad,
        clockSnapshot,
      },
    };
    try {
      localStorage.setItem('token', 'sessao-qa');
      markExplicitScoutStart();
      expect(hasExplicitScoutStart()).toBe(true);

      let assigned: string | null = null;
      let route: SoftDashboardRoute = {
        pathname: '/scout-realtime',
        currentRoute: 'login',
        leftRealtime: false,
        activeTab: 'dashboard',
      };
      const kept = retainScoutProgressOnLeave(clockSnapshot);
      const kind = exitLiveScoutToDashboard({
        hasLiveOpener: false,
        pushState: () => {},
        assign: (url) => {
          assigned = url;
        },
        close: () => {},
        onSoftNavigateDashboard: () => {
          route = onSoftNavigateDashboard(route);
        },
      });

      expect(kind).toBe('soft');
      expect(shouldClearExplicitStartOnLeave()).toBe(false);
      expect(screenAfterLiveScoutExit(route)).toBe('dashboard');
      expect(route.pathname).toBe('/dashboard');
      expect(route.currentRoute).toBe('app');
      expect(route.leftRealtime).toBe(true);
      expect(route.activeTab).toBe('dashboard');
      expect(assigned).toBeNull();

      expect(kept.explicitStart).toBe(true);
      expect(kept.clockSnapshot).toEqual(clockSnapshot);
      expect(hasExplicitScoutStart()).toBe(true);
      expect(sessionStorage.getItem(REALTIME_FRESH_KEY)).toBe('1');
      expect(localStorage.getItem('token')).toBe('sessao-qa');
      expect(peekOpenPrep()).toBeNull();
      expect(localStorage.getItem(OPEN_PREP_KEY)).toBeNull();
      expect(
        shouldReturnUnconfirmedRealtimeToPrep(
          { ...match, lineup: { ...match.lineup, clockSnapshot: kept.clockSnapshot } },
          kept.explicitStart
        )
      ).toBe(false);

      const preGameClock = {
        state: 'PRE_JOGO' as const,
        currentTimeSeconds: 0,
        period: '1T' as const,
        isRunning: false,
        firstHalfLocked: false,
      };
      const preGame = {
        ...match,
        lineup: { ...match.lineup, clockSnapshot: preGameClock },
      };
      const keptPreGame = retainScoutProgressOnLeave(preGameClock);
      expect(keptPreGame.explicitStart).toBe(true);
      expect(keptPreGame.clockSnapshot).toEqual(preGameClock);
      expect(shouldReturnUnconfirmedRealtimeToPrep(preGame, keptPreGame.explicitStart)).toBe(false);
    } finally {
      globalThis.localStorage = previousLocal;
      globalThis.sessionStorage = previousSession;
    }
  });

  it('finalizar guarda relógio, início e análise e abre a tabela sem assign', () => {
    const previousLocal = globalThis.localStorage;
    const previousSession = globalThis.sessionStorage;
    globalThis.localStorage = storageMock();
    globalThis.sessionStorage = storageMock();
    const clockSnapshot = {
      state: 'ENCERRADO' as const,
      currentTimeSeconds: 1200,
      period: '2T' as const,
      isRunning: false,
      firstHalfLocked: true,
    };
    const match = {
      status: 'encerrado' as const,
      postMatchEventCount: 4,
      teamStats: { goals: 2, passesCorrect: 0 },
      playerStats: {},
      lineup: {
        players: squad,
        selectedPlayerIds: squad,
        ballPossessionStart: 'us' as const,
        clockSnapshot,
      },
    };
    try {
      localStorage.setItem('token', 'sessao-qa');
      markExplicitScoutStart();
      let assigned: string | null = null;
      let pushed: string | null = null;
      let route: SoftDashboardRoute = {
        pathname: '/scout-realtime',
        currentRoute: 'login',
        leftRealtime: false,
        activeTab: 'dashboard',
      };
      const kind = finalizeLiveScoutToDashboard({
        matchId: 'jogo-final',
        hasLiveOpener: false,
        pushState: (url) => {
          pushed = url;
        },
        assign: (url) => {
          assigned = url;
        },
        close: () => {},
        clockSnapshot,
        onSoftNavigateDashboard: () => {
          route = onSoftNavigateDashboard(route, {
            openAnalysis: Boolean(peekOpenMatchAnalysisId()),
            analysisMatchId: peekOpenMatchAnalysisId(),
          });
        },
      });

      expect(kind).toBe('soft');
      expect(shouldClearExplicitStartOnFinalize()).toBe(false);
      expect(assigned).toBeNull();
      expect(pushed).toBeNull();
      expect(route.pathname).toBe('/dashboard/partida/jogo-final');
      expect(route.currentRoute).toBe('app');
      expect(route.leftRealtime).toBe(true);
      expect(route.activeTab).toBe('table');
      expect(route.activeTab).not.toBe('dashboard');
      expect(screenAfterLiveScoutExit(route)).toBe('calendar');
      expect(peekOpenMatchAnalysisId()).toBe('jogo-final');
      expect(localStorage.getItem(OPEN_MATCH_ANALYSIS_KEY)).toBe('jogo-final');
      expect(shouldKeepSessionAfterFinalize()).toBe(true);
      expect(hasExplicitScoutStart()).toBe(true);
      expect(sessionStorage.getItem(REALTIME_FRESH_KEY)).toBe('1');
      expect(clockSnapshot.state).toBe('ENCERRADO');
      expect(clockSnapshot.currentTimeSeconds).toBe(1200);
      expect(localStorage.getItem('token')).toBe('sessao-qa');
      expect(peekOpenPrep()).toBeNull();
      expect(localStorage.getItem(OPEN_PREP_KEY)).toBeNull();
      expect(shouldReturnUnconfirmedRealtimeToPrep(match, hasExplicitScoutStart())).toBe(false);
    } finally {
      globalThis.localStorage = previousLocal;
      globalThis.sessionStorage = previousSession;
    }
  });

  it('finalizar sem router faz assign e não apaga o relógio nem o início', () => {
    const previousLocal = globalThis.localStorage;
    const previousSession = globalThis.sessionStorage;
    globalThis.localStorage = storageMock();
    globalThis.sessionStorage = storageMock();
    const clockSnapshot = {
      state: 'ENCERRADO' as const,
      currentTimeSeconds: 1200,
      period: '2T' as const,
      isRunning: false,
      firstHalfLocked: true,
    };
    try {
      markExplicitScoutStart();
      let assigned: string | null = null;
      let pushed: string | null = null;
      const kind = finalizeLiveScoutToDashboard({
        matchId: 'jogo-final',
        hasLiveOpener: false,
        pushState: (url) => {
          pushed = url;
        },
        assign: (url) => {
          assigned = url;
        },
        close: () => {},
        clockSnapshot,
      });
      expect(kind).toBe('missing-router');
      expect(assigned).toBe('/dashboard/partida/jogo-final');
      expect(pushed).toBeNull();
      expect(hasExplicitScoutStart()).toBe(true);
      expect(clockSnapshot.currentTimeSeconds).toBe(1200);
      expect(peekOpenMatchAnalysisId()).toBe('jogo-final');
      expect(shouldKeepSessionAfterFinalize()).toBe(true);
      expect(peekOpenPrep()).toBeNull();
    } finally {
      globalThis.localStorage = previousLocal;
      globalThis.sessionStorage = previousSession;
    }
  });
});
