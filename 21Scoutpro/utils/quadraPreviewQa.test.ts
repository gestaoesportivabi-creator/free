/**
 * @vitest-environment happy-dom
 */
import { createElement, type ReactElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import { LiveScoutCourt } from '../components/liveScout/LiveScoutCourt';
import { QuadraScoutPreview } from '../components/liveScout/QuadraScoutPreview';
import { ShotHeatMap } from '../components/liveScout/ShotHeatMap';
import { countOurFinalizations, type ShotHeatSource } from './shotCourtZones';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('QA da quadra em /dev/quadra', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    window.history.replaceState({}, '', '/dev/quadra');
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function render(element: ReactElement) {
    act(() => {
      root.render(element);
    });
  }

  it('mantém /dev/quadra depois da inicialização, para o reload não cair na home', () => {
    render(createElement(App));
    expect(window.location.pathname).toBe('/dev/quadra');
    expect(container.querySelector('h1')?.textContent).toMatch(/Quadra/i);
  });

  it('põe o relógio no círculo central, dentro da quadra', () => {
    render(
      createElement(LiveScoutCourt, {
        onSelectZone: () => {},
        children: createElement('button', { type: 'button' }, 'Pausa'),
      }),
    );
    const svg = container.querySelector('svg');
    const clock = container.querySelector('[data-testid="court-clock"]');
    const courtFace = container.querySelector('[data-testid="live-scout-court-face"]');
    expect(svg).toBeTruthy();
    expect(clock).toBeTruthy();
    expect(svg!.querySelector('button')).toBeNull();
    expect(courtFace!.contains(clock)).toBe(true);
    expect(clock!.className).toMatch(/top-1\/2/);
    expect(clock!.className).toMatch(/left-1\/2/);
  });

  it('no 2º tempo inverte gol adversário e nosso gol, e o toque no alto vira nossa área', () => {
    const picked: string[] = [];
    render(
      createElement(LiveScoutCourt, {
        sidesInverted: true,
        onSelectZone: (zone: string) => {
          picked.push(zone);
        },
      }),
    );
    expect(container.querySelector('[data-testid="court-goal-top"]')?.textContent).toBe('NOSSO GOL');
    expect(container.querySelector('[data-testid="court-goal-bottom"]')?.textContent).toBe('GOL ADVERSÁRIO');
    const topArea = container.querySelector('[data-testid="shot-zone-AREA_DEF"]');
    expect(topArea).toBeTruthy();
    act(() => {
      topArea!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(picked).toEqual(['AREA_DEF']);
  });

  it('área adversária e lateral direita de ataque gravam o mesmo rótulo no 1º e no 2º tempo', () => {
    const cases: Array<{ inverted: boolean; label: string; zone: string }> = [
      { inverted: false, label: 'Área adversária', zone: 'AREA_ADV' },
      { inverted: false, label: 'Lateral direita de ataque', zone: 'LAT_AT_DIR' },
      { inverted: true, label: 'Área adversária', zone: 'AREA_ADV' },
      { inverted: true, label: 'Lateral direita de ataque', zone: 'LAT_AT_DIR' },
    ];
    for (const item of cases) {
      const picked: string[] = [];
      render(
        createElement(LiveScoutCourt, {
          sidesInverted: item.inverted,
          onSelectZone: (zone: string) => {
            picked.push(zone);
          },
        }),
      );
      const target = [...container.querySelectorAll('[data-testid^="shot-zone-"]')].find((node) =>
        (node.getAttribute('aria-label') || '').startsWith(item.label),
      );
      expect(target, `${item.label} invertido=${item.inverted}`).toBeTruthy();
      expect(target!.getAttribute('data-testid')).toBe(`shot-zone-${item.zone}`);
      act(() => {
        target!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      expect(picked).toEqual([item.zone]);
      act(() => {
        root.render(
          createElement(LiveScoutCourt, {
            sidesInverted: item.inverted,
            selectedZone: item.zone as 'AREA_ADV' | 'LAT_AT_DIR',
            onSelectZone: () => {},
          }),
        );
      });
      expect(container.querySelector('[data-testid="shot-zone-prompt"]')?.textContent).toBe(item.label);
    }
  });

  it('o círculo central continua clicável com o relógio por cima, e o botão de pausa não escolhe a zona', () => {
    const picked: string[] = [];
    let paused = 0;
    render(
      createElement(
        LiveScoutCourt,
        {
          onSelectZone: (zone: string) => {
            picked.push(zone);
          },
        },
        createElement(
          'button',
          {
            type: 'button',
            'data-testid': 'clock-pause',
            onClick: () => {
              paused += 1;
            },
          },
          'Pausa',
        ),
      ),
    );
    const clock = container.querySelector('[data-testid="court-clock"]');
    const pill = clock?.firstElementChild;
    expect(clock?.className).toMatch(/pointer-events-none/);
    expect(clock?.className).toMatch(/\[&_button\]:pointer-events-auto/);
    expect(pill?.className).toMatch(/pointer-events-none/);
    expect(pill?.className).not.toMatch(/pointer-events-auto/);
    act(() => {
      container.querySelector('[data-testid="shot-zone-CENTRO"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(picked).toEqual(['CENTRO']);
    act(() => {
      (container.querySelector('[data-testid="clock-pause"]') as HTMLButtonElement).click();
    });
    expect(paused).toBe(1);
    expect(picked).toEqual(['CENTRO']);
  });

  it('contínuo, zonas e fita somam as mesmas 8 finalizações', () => {
    const oito: ShotHeatSource[] = [
      { action: 'goal', period: '1T', shotOriginZone: 'AREA_ADV' },
      { action: 'goal', period: '2T', shotOriginZone: 'AREA_ADV' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'FAIXA_AT' },
      { action: 'shotOn', period: '2T', shotOriginZone: 'LAT_AT_DIR' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'LAT_AT_ESQ' },
      { action: 'shotOff', period: '1T', shotOriginZone: 'CENTRO' },
      { action: 'shotOff', period: '2T', shotOriginZone: 'FAIXA_DF' },
      { action: 'shotPost', period: '1T', shotOriginZone: 'ENTRE_DEF' },
    ];
    render(createElement(ShotHeatMap, { events: oito }));
    const sumDrawn = () =>
      [...container.querySelectorAll('[data-testid="heat-count"]')].reduce(
        (sum, node) => sum + Number(node.textContent || 0),
        0,
      );
    expect(container.querySelector('[data-testid="heat-side-ours"]')?.textContent).toMatch(/8/);
    expect(sumDrawn()).toBe(8);
    act(() => {
      (container.querySelector('[data-testid="heat-mode-continuous"]') as HTMLButtonElement).click();
    });
    expect(sumDrawn()).toBe(8);
    expect(countOurFinalizations(oito)).toBe(8);
  });

  it('em 390 a lateral direita continua selecionável com o Pausa na tela', () => {
    render(createElement(QuadraScoutPreview));
    const pause = container.querySelector('[data-testid="preview-pause"]');
    const rightWing = container.querySelector('[data-testid="shot-zone-LAT_AT_DIR"]');
    const svg = container.querySelector('[data-testid="live-scout-court"] svg');
    expect(pause).toBeTruthy();
    expect(svg!.contains(pause)).toBe(false);
    act(() => {
      rightWing!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.querySelector('[data-testid="shot-zone-prompt"]')?.textContent).toMatch(/direita/i);
  });

  it('pausado trava chute, gol e tiro livre e avisa na tela', () => {
    render(createElement(QuadraScoutPreview));
    const pause = container.querySelector('[data-testid="preview-pause"]') as HTMLButtonElement;
    const shot = container.querySelector('[data-testid="preview-shot"]') as HTMLButtonElement;
    const goal = container.querySelector('[data-testid="preview-goal"]') as HTMLButtonElement;
    const freeKick = container.querySelector('[data-testid="preview-free-kick"]') as HTMLButtonElement;

    act(() => {
      pause.click();
    });
    expect(pause.textContent).toMatch(/Vai/i);
    expect(container.querySelector('[data-testid="preview-paused-lock"]')?.textContent).toMatch(/travados/i);
    expect(shot.disabled).toBe(true);
    expect(goal.disabled).toBe(true);
    expect(freeKick.disabled).toBe(true);
    expect(shot.className).toMatch(/cursor-not-allowed/);

    act(() => {
      shot.click();
      goal.click();
      freeKick.click();
    });
    expect(container.querySelector('[data-testid="preview-results"]')).toBeNull();
    expect(container.querySelector('[data-testid="preview-last-event"]')?.textContent).toMatch(/Nenhum lance/i);

    act(() => {
      pause.click();
    });
    expect(shot.disabled).toBe(false);
    expect(container.querySelector('[data-testid="preview-paused-lock"]')).toBeNull();
    act(() => {
      shot.click();
    });
    expect(container.querySelector('[data-testid="preview-results"]')).toBeTruthy();
  });
});
