import { expect, test } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? '';
const local = /localhost|127\.0\.0\.1/.test(base);

test.describe('coleta mobile 390x844', () => {
  test.skip(!local, 'mede só o harness local /dev/coleta');

  test.use({ viewport: { width: 390, height: 844 } });

  test('quadra ocupa a largura e nenhum botão de lance fica por cima', async ({ page }) => {
    await page.goto('/dev/coleta');
    const refuse = page.getByRole('button', { name: 'Recusar' });
    if (await refuse.isVisible().catch(() => false)) await refuse.click();

    const face = page.getByTestId('live-scout-court-face');
    await expect(face).toBeVisible();

    const metrics = await page.evaluate(() => {
      const faceEl = document.querySelector('[data-testid="live-scout-court-face"]');
      const clock = document.querySelector('[data-testid="court-clock"]');
      if (!faceEl) throw new Error('quadra ausente');
      const faceRect = faceEl.getBoundingClientRect();
      const actionIds = [
        'event-selector-foul',
        'event-selector-corner',
        'event-selector-pass',
        'event-selector-shot',
        'event-selector-goal',
      ];
      const actions = actionIds.map((id) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        if (!el) return { id, missing: true as const };
        const r = el.getBoundingClientRect();
        const ix = Math.max(0, Math.min(r.right, faceRect.right) - Math.max(r.left, faceRect.left));
        const iy = Math.max(0, Math.min(r.bottom, faceRect.bottom) - Math.max(r.top, faceRect.top));
        return {
          id,
          missing: false as const,
          top: r.top,
          height: r.height,
          overlapsCourt: ix > 1 && iy > 1,
        };
      });
      const zones = [...document.querySelectorAll('[data-testid^="shot-zone-"]')]
        .filter((el) => el.getAttribute('data-testid') !== 'shot-zone-prompt')
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { id: el.getAttribute('data-testid'), min: Math.min(r.width, r.height) };
        });
      const clockRect = clock?.getBoundingClientRect();
      const clockCovered = clockRect
        ? actions.some((action) => {
            if (action.missing) return false;
            const el = document.querySelector(`[data-testid="${action.id}"]`);
            if (!el) return false;
            const r = el.getBoundingClientRect();
            const ix = Math.max(0, Math.min(r.right, clockRect.right) - Math.max(r.left, clockRect.left));
            const iy = Math.max(0, Math.min(r.bottom, clockRect.bottom) - Math.max(r.top, clockRect.top));
            return ix > 1 && iy > 1;
          })
        : true;
      return {
        viewportWidth: window.innerWidth,
        faceWidth: faceRect.width,
        faceHeight: faceRect.height,
        faceRatio: faceRect.width / window.innerWidth,
        actions,
        zones,
        clockCovered,
      };
    });

    expect(metrics.faceHeight).toBeGreaterThan(200);
    expect(metrics.faceRatio).toBeGreaterThanOrEqual(0.9);
    expect(metrics.clockCovered).toBe(false);
    for (const action of metrics.actions) {
      expect(action.missing, action.id).toBe(false);
      if (!action.missing) {
        expect(action.overlapsCourt, action.id).toBe(false);
        expect(action.top).toBeGreaterThanOrEqual(metrics.faceHeight > 0 ? 0 : 0);
      }
    }
    const faceBottom = await face.evaluate((el) => el.getBoundingClientRect().bottom);
    for (const id of ['event-selector-foul', 'event-selector-pass', 'event-selector-shot']) {
      const top = await page.getByTestId(id).evaluate((el) => el.getBoundingClientRect().top);
      expect(top, id).toBeGreaterThanOrEqual(faceBottom - 1);
    }
    expect(metrics.zones.length).toBeGreaterThanOrEqual(11);
    for (const zone of metrics.zones) {
      expect(zone.min, zone.id ?? 'zona').toBeGreaterThanOrEqual(44);
    }

    await page.getByTestId('clock-continue').click();
    await page.getByTestId('shot-zone-AREA_ADV').click();
    await expect(page.getByTestId('shot-zone-prompt')).toContainText(/área adversária/i);

    const recent = page.getByTestId('recent-event-item');
    await expect(recent.first()).toContainText('Gol');
    await expect(recent.first()).toContainText('QA Atleta 4');
  });
});
