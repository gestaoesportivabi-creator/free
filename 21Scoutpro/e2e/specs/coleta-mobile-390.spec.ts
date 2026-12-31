import { expect, test } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? '';
const local = /localhost|127\.0\.0\.1/.test(base);

test.describe('coleta mobile 390x844', () => {
  test.skip(!local, 'mede só o harness local /dev/coleta');

  test.use({ viewport: { width: 390, height: 844 } });

  test('quadra inteira, relógio e botões cabem juntos sem rolagem', async ({ page }) => {
    await page.goto('/dev/coleta');
    const refuse = page.getByRole('button', { name: 'Recusar' });
    if (await refuse.isVisible().catch(() => false)) await refuse.click();

    const face = page.getByTestId('live-scout-court-face');
    await expect(face).toBeVisible();
    // A janela entra com translateY. Medir no meio da animação encolhe a folga da faixa.
    await page.waitForFunction(() => {
      const root = document.querySelector('.animate-fade-in');
      return !root || getComputedStyle(root).transform === 'none';
    });
    await expect(page.getByTestId('court-goal-top')).toBeVisible();
    await expect(page.getByTestId('court-goal-bottom')).toBeVisible();
    await expect(page.getByTestId('court-clock')).toBeVisible();
    await expect(page.getByTestId('clock-time')).toBeVisible();

    const metrics = await page.evaluate(() => {
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const rectOf = (selector: string) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          top: r.top,
          bottom: r.bottom,
          left: r.left,
          right: r.right,
          width: r.width,
          height: r.height,
        };
      };
      const inside = (box: { top: number; bottom: number; left: number; right: number; width: number; height: number } | null) =>
        Boolean(
          box
          && box.width > 0
          && box.height > 0
          && box.top >= -0.5
          && box.left >= -0.5
          && box.bottom <= viewport.height + 0.5
          && box.right <= viewport.width + 0.5,
        );
      const overlaps = (
        a: { top: number; bottom: number; left: number; right: number } | null,
        b: { top: number; bottom: number; left: number; right: number } | null,
      ) => {
        if (!a || !b) return false;
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return ix > 1 && iy > 1;
      };

      const faceBox = rectOf('[data-testid="live-scout-court-face"]');
      const clockBox = rectOf('[data-testid="court-clock"]');
      const goalTop = rectOf('[data-testid="court-goal-top"]');
      const goalBottom = rectOf('[data-testid="court-goal-bottom"]');
      const required = [
        'court-clock',
        'clock-time',
        'live-scout-court-face',
        'court-goal-top',
        'court-goal-bottom',
        'event-selector-foul',
        'event-selector-corner',
        'event-selector-pass',
        'event-selector-shot',
        'undo-last-event',
        'recent-event-item',
      ].map((id) => {
        const box = rectOf(`[data-testid="${id}"]`);
        return { id, box, inside: inside(box) };
      });
      const actionIds = [
        'event-selector-foul',
        'event-selector-corner',
        'event-selector-pass',
        'event-selector-shot',
        'undo-last-event',
      ];
      const actions = actionIds.map((id) => {
        const box = rectOf(`[data-testid="${id}"]`);
        return {
          id,
          box,
          overlapsCourt: overlaps(box, faceBox),
          overlapsClock: overlaps(box, clockBox),
        };
      });
      const zones = [...document.querySelectorAll('[data-testid^="shot-zone-"]')]
        .filter((el) => el.getAttribute('data-testid') !== 'shot-zone-prompt')
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { id: el.getAttribute('data-testid'), min: Math.min(r.width, r.height) };
        });
      const surface = rectOf('[data-testid="court-playing-surface"]');
      const labelText = (id: string) => (document.querySelector(`[data-testid="${id}"]`)?.textContent || '').replace(/\s+/g, ' ').trim();
      const clipped = (id: string) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        if (!el) return true;
        const r = el.getBoundingClientRect();
        return r.height < 10 || r.width < 40 || el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      };
      const luminance = (color: string) => {
        const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return 0;
        const lin = [m[1], m[2], m[3]].map((v) => {
          const c = Number(v) / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      };
      const contrast = (id: string) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        if (!el) return 0;
        const style = getComputedStyle(el);
        const fg = luminance(style.color);
        const bg = luminance(style.backgroundColor);
        const lighter = Math.max(fg, bg);
        const darker = Math.min(fg, bg);
        return (lighter + 0.05) / (darker + 0.05);
      };
      const labelsOutsideDrawing = Boolean(
        surface
        && goalTop
        && goalBottom
        && goalTop.bottom <= surface.top + 0.5
        && goalBottom.top >= surface.bottom - 0.5
        && !clipped('court-goal-top')
        && !clipped('court-goal-bottom')
        && labelText('court-goal-top') === 'GOL ADVERSÁRIO'
        && labelText('court-goal-bottom') === 'NOSSO GOL',
      );
      const recent = document.querySelector('[data-testid="recent-event-item"]');
      const strip = document.querySelector('[data-testid="recent-events-mobile"]');
      const courtNames = [...document.querySelectorAll('[data-player-place="court"] span:nth-of-type(2)')].map((span) => ({
        text: (span.textContent || '').trim(),
        font: Number.parseFloat(getComputedStyle(span).fontSize),
        clipped: span.scrollWidth > span.clientWidth + 1 || span.scrollHeight > span.clientHeight + 1,
      }));
      return {
        stripBottomGap: strip ? window.innerHeight - strip.getBoundingClientRect().bottom : 0,
        courtNames,
        scrollY: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        viewport,
        faceBox,
        faceRatio: faceBox ? faceBox.width / viewport.width : 0,
        required,
        actions,
        zones,
        labelsOutsideDrawing,
        clockInside: inside(clockBox),
        recentText: (recent?.textContent || '').replace(/\s+/g, ' ').trim(),
        buttonContrast: {
          foul: contrast('event-selector-foul'),
          corner: contrast('event-selector-corner'),
          pass: contrast('event-selector-pass'),
          shot: contrast('event-selector-shot'),
        },
      };
    });

    expect(metrics.scrollY).toBe(0);
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.viewport.height + 1);
    expect(metrics.faceBox).toBeTruthy();
    expect(metrics.faceRatio).toBeGreaterThanOrEqual(0.9);
    expect(metrics.labelsOutsideDrawing).toBe(true);
    expect(metrics.recentText).toMatch(/Gol/);
    expect(metrics.recentText).toMatch(/QA Atleta 4/);
    expect(metrics.recentText).toMatch(/Área/);
    expect(metrics.stripBottomGap).toBeGreaterThanOrEqual(24);
    expect(metrics.courtNames.length).toBe(5);
    expect(metrics.courtNames.some((item) => item.text.length > 'QA Atleta 1'.length)).toBe(true);
    for (const item of metrics.courtNames) {
      expect(item.font, item.text).toBeGreaterThanOrEqual(12);
      expect(item.clipped, item.text).toBe(false);
      expect(item.text.length, item.text).toBeGreaterThan(0);
    }
    expect(metrics.buttonContrast.foul).toBeGreaterThanOrEqual(4.5);
    expect(metrics.buttonContrast.corner).toBeGreaterThanOrEqual(4.5);
    expect(metrics.buttonContrast.pass).toBeGreaterThanOrEqual(4.5);
    expect(metrics.buttonContrast.shot).toBeGreaterThanOrEqual(4.5);
    expect(metrics.clockInside).toBe(true);
    expect(metrics.faceBox!.top).toBeGreaterThanOrEqual(0);
    expect(metrics.faceBox!.bottom).toBeLessThanOrEqual(metrics.viewport.height);
    expect(metrics.faceBox!.height).toBeGreaterThan(200);

    for (const item of metrics.required) {
      expect(item.box, item.id).toBeTruthy();
      expect(item.inside, `${item.id} fora da viewport 390x844`).toBe(true);
    }
    for (const action of metrics.actions) {
      expect(action.box, action.id).toBeTruthy();
      expect(action.overlapsCourt, action.id).toBe(false);
      expect(action.overlapsClock, action.id).toBe(false);
      expect(action.box!.top, action.id).toBeGreaterThanOrEqual(metrics.faceBox!.bottom - 1);
    }
    const goalBottom = await page.getByTestId('court-goal-bottom').evaluate((el) => el.getBoundingClientRect().bottom);
    for (const id of ['event-selector-foul', 'event-selector-corner', 'event-selector-pass', 'event-selector-shot']) {
      const top = await page.getByTestId(id).evaluate((el) => el.getBoundingClientRect().top);
      expect(top, id).toBeGreaterThanOrEqual(goalBottom - 1);
    }
    expect(metrics.zones.length).toBeGreaterThanOrEqual(11);
    for (const zone of metrics.zones) {
      expect(zone.min, zone.id ?? 'zona').toBeGreaterThanOrEqual(44);
    }

    await page.getByTestId('clock-continue').click();
    await page.getByTestId('shot-zone-AREA_ADV').click();
    await expect(page.getByTestId('shot-zone-prompt')).toContainText(/área adversária/i);
  });

  test('gol guarda a região selecionada e, sem região, a tela não mostra uma zona valendo', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('scout21_consent_v1', 'denied'));
    await page.goto('/dev/coleta');
    const refuse = page.getByRole('button', { name: 'Recusar' });
    if (await refuse.isVisible().catch(() => false)) await refuse.click();
    const closeNews = page.getByRole('dialog', { name: /insights de futsal/i }).getByRole('button', { name: 'Fechar' });
    if (await closeNews.isVisible().catch(() => false)) await closeNews.click();
    await page.getByTestId('live-scout-court-face').waitFor();
    await page.getByTestId('clock-continue').click();

    await expect(page.getByTestId('shot-zone-prompt')).toHaveText(/toque a região/i);
    await page.getByTestId('shot-zone-AREA_ADV').click();
    await expect(page.getByTestId('shot-zone-prompt')).toContainText(/área adversária/i);
    await page.locator('[data-testid^="player-button-"]').filter({ hasText: 'QA Atleta 5' }).click();
    await page.getByTestId('event-selector-goal').click();
    const author = page.getByText(/autor do gol/i);
    if (await author.isVisible().catch(() => false)) {
      await page.locator('[data-testid^="player-button-"]').filter({ hasText: 'QA Atleta 5' }).click();
    }
    await expect(page.getByTestId('recent-event-zone')).toContainText(/área adv/i);
    await expect(page.getByTestId('shot-zone-prompt')).toHaveText(/toque a região/i);

    const noAssist = page.getByRole('button', { name: /sem assistência/i });
    if (await noAssist.isVisible().catch(() => false)) await noAssist.click();
    if (await closeNews.isVisible().catch(() => false)) await closeNews.click();
    const resume = page.getByTestId('clock-continue');
    if (await resume.isVisible().catch(() => false)) await resume.click();
    await page.locator('[data-testid^="player-button-"]').filter({ hasText: 'QA Atleta 4' }).click();
    await page.getByTestId('event-selector-goal').click();
    await expect(page.getByTestId('recent-event-item')).toContainText(/QA Atleta 4/);
    await expect(page.getByTestId('recent-event-zone')).toHaveCount(0);
    await expect(page.getByTestId('shot-zone-prompt')).toHaveText(/toque a região/i);
  });

  test('botão de eventos fica fora da quadra no 1º e no 2º tempo', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('scout21_consent_v1', 'denied'));
    await page.goto('/dev/coleta');
    const refuse = page.getByRole('button', { name: 'Recusar' });
    if (await refuse.isVisible().catch(() => false)) await refuse.click();
    const closeNews = page.getByRole('dialog', { name: /insights de futsal/i }).getByRole('button', { name: 'Fechar' });
    if (await closeNews.isVisible().catch(() => false)) await closeNews.click();
    await page.getByTestId('live-scout-court-face').waitFor();
    await page.waitForFunction(() => {
      const root = document.querySelector('.animate-fade-in');
      return !root || getComputedStyle(root).transform === 'none';
    });

    const measure = async () => page.evaluate(() => {
      const face = document.querySelector('[data-testid="live-scout-court-face"]')!.getBoundingClientRect();
      const button = document.querySelector('[data-testid="logs-open-mobile"]')!.getBoundingClientRect();
      const overlaps = button.left < face.right - 1
        && button.right > face.left + 1
        && button.top < face.bottom - 1
        && button.bottom > face.top + 1;
      const zones = [...document.querySelectorAll('[data-testid^="shot-zone-"]')]
        .filter((el) => el.getAttribute('data-testid') !== 'shot-zone-prompt')
        .map((el) => {
          const rect = el.getBoundingClientRect();
          return Math.min(rect.width, rect.height);
        });
      const labels = [...document.querySelectorAll('[data-testid="court-zone-labels"] span')].map((el) => {
        const rect = el.getBoundingClientRect();
        const hit = rect.left < button.right - 1
          && rect.right > button.left + 1
          && rect.top < button.bottom - 1
          && rect.bottom > button.top + 1;
        return { text: (el.textContent || '').trim(), hit };
      });
      return {
        overlaps,
        buttonBottom: button.bottom,
        faceTop: face.top,
        minZone: Math.min(...zones),
        labelHits: labels.filter((item) => item.hit).map((item) => item.text),
        inverted: document.querySelector('[data-testid="live-scout-court"]')?.getAttribute('data-sides-inverted'),
      };
    });

    const first = await measure();
    expect(first.overlaps).toBe(false);
    expect(first.buttonBottom).toBeLessThanOrEqual(first.faceTop + 1);
    expect(first.minZone).toBeGreaterThanOrEqual(44);
    expect(first.labelHits).toEqual([]);

    const dismissNews = async () => {
      const news = page.getByRole('dialog', { name: /insights de futsal/i });
      if (await news.isVisible().catch(() => false)) {
        await news.getByRole('button', { name: 'Fechar' }).click();
      }
    };
    await dismissNews();
    await page.getByTestId('clock-continue').click();
    await dismissNews();
    await page.getByTestId('clock-end-first-half').click();
    await page.getByTestId('clock-end-first-half-confirm').click();
    await dismissNews();
    const resumeHalf = page.getByRole('button', { name: /Retomar após o intervalo/i });
    if (await resumeHalf.isVisible().catch(() => false)) await resumeHalf.click();
    else await page.getByTestId('clock-start-second-half').click();
    await dismissNews();
    await expect(page.getByTestId('live-scout-court')).toHaveAttribute('data-sides-inverted', 'true');
    const second = await measure();
    expect(second.inverted).toBe('true');
    expect(second.overlaps).toBe(false);
    expect(second.buttonBottom).toBeLessThanOrEqual(second.faceTop + 1);
    expect(second.labelHits).toEqual([]);
    expect(second.minZone).toBeGreaterThanOrEqual(44);
    await page.getByRole('button', { name: 'Sem posse' }).click();
    const withoutBall = await measure();
    expect(withoutBall.overlaps).toBe(false);
    expect(withoutBall.minZone).toBeGreaterThanOrEqual(44);
    expect(withoutBall.labelHits).toEqual([]);
  });
});
