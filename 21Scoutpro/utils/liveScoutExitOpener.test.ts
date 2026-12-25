import { describe, expect, it } from 'vitest';
import { exitLiveScoutToDashboard } from './liveScoutExit';
import { performFinalizeNavigation } from './sessionRestore';

describe('saída da coleta sem recarregar', () => {
  it('com opener fecha o popup e não chama assign nem o router', () => {
    let closed = 0;
    let assigned: string | null = null;
    let routed = 0;
    let kept = 0;
    const kind = exitLiveScoutToDashboard({
      hasLiveOpener: true,
      pushState: () => {},
      assign: (url) => {
        assigned = url;
      },
      close: () => {
        closed += 1;
      },
      onSoftNavigateDashboard: () => {
        routed += 1;
      },
      keepSession: () => {
        kept += 1;
      },
    });
    expect(kind).toBe('close-opener');
    expect(closed).toBe(1);
    expect(kept).toBe(1);
    expect(routed).toBe(0);
    expect(assigned).toBeNull();
  });

  it('Finalizar com opener também fecha, sem location.assign', () => {
    let closed = 0;
    let assigned: string | null = null;
    const kind = performFinalizeNavigation({
      hasLiveOpener: true,
      pushState: () => {},
      assign: (url) => {
        assigned = url;
      },
      close: () => {
        closed += 1;
      },
      softRoute: () => {},
    });
    expect(kind).toBe('close-opener');
    expect(closed).toBe(1);
    expect(assigned).toBeNull();
  });

  it('softRoute do Finalizar troca a rota e deixa assign intacto', () => {
    let assigned: string | null = null;
    let routed = 0;
    const kind = performFinalizeNavigation({
      hasLiveOpener: false,
      pushState: () => {},
      assign: (url) => {
        assigned = url;
      },
      close: () => {},
      softRoute: () => {
        routed += 1;
      },
    });
    expect(kind).toBe('soft');
    expect(routed).toBe(1);
    expect(assigned).toBeNull();
  });
});
