import { describe, expect, it } from 'vitest';
import {
  exitLiveScoutToDashboard,
  onSoftNavigateDashboard,
  retainScoutProgressOnLeave,
  screenAfterLiveScoutExit,
  shouldClearExplicitStartOnLeave,
  type SoftDashboardRoute,
} from './liveScoutExit';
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
});
