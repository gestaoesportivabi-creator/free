/**
 * @vitest-environment happy-dom
 */
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LiveScoutCourt } from '../components/liveScout/LiveScoutCourt';
import { liveCourtSidesInverted } from './liveCourtSides';
import { resolveLiveTeamName } from './liveTeamName';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('coleta ao vivo em 390', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('não prende a quadra num painel com rolagem interna', () => {
    const source = readFileSync(resolve(__dirname, '../components/MatchScoutingWindow.tsx'), 'utf8');
    const panel = source.slice(source.indexOf('data-testid="match-clock-panel"'), source.indexOf('data-testid="match-clock-panel"') + 700);
    expect(panel).toMatch(/overflow-hidden/);
    expect(panel).not.toMatch(/overflow-y-auto/);
    expect(source).not.toMatch(/min-h-\[240px\]/);
    expect(source).toMatch(/data-testid="live-period-controls"/);
    expect(source).toMatch(/data-testid="live-bottom-actions"/);
    expect(source).toMatch(/data-testid="undo-last-event"/);
    expect(source).toMatch(/\+ assistência/);
    expect(source).toMatch(/goal-assist-strip/);
    expect(source).toMatch(/redo-last-event/);
    expect(source).toMatch(/tape-edit-panel/);
    expect(source).toMatch(/undoActionLabel/);
    expect(source).toMatch(/data-testid="clock-end-first-half"/);
    expect(source).toMatch(/data-testid="event-selector-penalty"/);
    expect(source).toMatch(/data-testid="event-selector-card"/);
  });

  it('desenha os dois gols e o relógio no centro da quadra', () => {
    act(() => {
      root.render(
        createElement(
          LiveScoutCourt,
          { onSelectZone: () => {} },
          createElement('span', { 'data-testid': 'clock-time' }, '00:00'),
        ),
      );
    });
    expect(container.querySelector('[data-testid="court-goal-top"]')?.textContent).toBe('GOL ADVERSÁRIO');
    expect(container.querySelector('[data-testid="court-goal-bottom"]')?.textContent).toBe('NOSSO GOL');
    expect(container.querySelector('[data-testid="court-clock"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="court-clock"]')?.className).toMatch(/pointer-events-none/);
    expect(container.querySelector('[data-testid="court-clock"]')?.firstElementChild?.className).toMatch(/pointer-events-none/);
    expect(container.querySelector('[data-testid="live-scout-court-face"]')?.className).toMatch(/overflow-hidden/);
  });

  it('mostra atalho de chute, gol e falta depois de tocar a zona', () => {
    act(() => {
      root.render(
        createElement(LiveScoutCourt, {
          selectedZone: 'AREA_ADV',
          onSelectZone: () => {},
          onClearZone: () => {},
          zoneActions: createElement('button', { type: 'button', 'data-testid': 'zone-quick-shot' }, 'Chute'),
        }),
      );
    });
    expect(container.querySelector('[data-testid="zone-quick-actions"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="zone-quick-shot"]')?.textContent).toBe('Chute');
  });

  it('inverte os lados no intervalo e no 2º tempo', () => {
    expect(liveCourtSidesInverted('1T', 'PRIMEIRO_TEMPO')).toBe(false);
    expect(liveCourtSidesInverted('1T', 'INTERVALO')).toBe(true);
    expect(liveCourtSidesInverted('2T', 'SEGUNDO_TEMPO')).toBe(true);
    act(() => {
      root.render(createElement(LiveScoutCourt, { sidesInverted: true, onSelectZone: () => {} }));
    });
    expect(container.querySelector('[data-testid="court-goal-top"]')?.textContent).toBe('NOSSO GOL');
    expect(container.querySelector('[data-testid="court-goal-bottom"]')?.textContent).toBe('GOL ADVERSÁRIO');
    expect(container.querySelector('[data-testid="live-scout-court"]')?.getAttribute('data-sides-inverted')).toBe('true');
  });

  it('no desktop a área ao lado do gol adversário leva o rótulo da área adversária', () => {
    act(() => {
      root.render(createElement(LiveScoutCourt, { landscape: true, onSelectZone: () => {} }));
    });
    const labels = [...container.querySelectorAll('[data-testid="court-zone-labels"] text')];
    const labelOf = (zone: string) => labels.find((node) => node.getAttribute('data-zone') === zone);
    const opponentArea = labelOf('AREA_ADV');
    const ourArea = labelOf('AREA_DEF');
    expect(opponentArea?.textContent).toBe('Área adv.');
    expect(ourArea?.textContent).toBe('Nossa área');
    // Dentro do grupo girado, a âncora continua a do desenho. A fórmula antiga punha a área adversária em x negativo.
    expect(Number(opponentArea?.getAttribute('x'))).toBe(128);
    expect(Number(opponentArea?.getAttribute('y'))).toBe(42);
    expect(Number(ourArea?.getAttribute('y'))).toBe(368);
    expect(opponentArea?.getAttribute('transform')).toMatch(/rotate\(-90/);

    act(() => {
      root.render(createElement(LiveScoutCourt, { landscape: true, sidesInverted: true, onSelectZone: () => {} }));
    });
    const inverted = [...container.querySelectorAll('[data-testid="court-zone-labels"] text')];
    const invertedOpponent = inverted.find((node) => node.getAttribute('data-zone') === 'AREA_ADV');
    expect(invertedOpponent?.textContent).toBe('Área adv.');
    expect(Number(invertedOpponent?.getAttribute('y'))).toBe(368);
    expect(container.querySelector('[data-testid="court-goal-left"]')?.textContent).toBe('GOL ADVERSÁRIO');
    expect(container.querySelector('[data-testid="court-goal-right"]')?.textContent).toBe('NOSSO GOL');
  });

  it('reabrir a coleta guarda o nome real do time', () => {
    expect(resolveLiveTeamName([{ nome: 'AD Blumenau' }], '')).toBe('AD Blumenau');
    expect(resolveLiveTeamName([], 'AD Blumenau')).toBe('AD Blumenau');
    expect(resolveLiveTeamName([{ nome: '  ' }], 'AD Blumenau')).toBe('AD Blumenau');
    expect(resolveLiveTeamName([], '')).toBe('Nossa equipe');
  });
});
