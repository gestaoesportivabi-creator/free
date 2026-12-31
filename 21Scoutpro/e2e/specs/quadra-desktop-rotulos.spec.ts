import { expect, test, type Page } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? '';
const local = /localhost|127\.0\.0\.1/.test(base);

async function nearestLabels(page: Page) {
  return page.evaluate(() => {
    const center = (el: Element) => {
      const box = el.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };
    const labels = [...document.querySelectorAll('[data-testid="court-zone-labels"] text')].map((el) => ({
      zone: el.getAttribute('data-zone'),
      text: (el.textContent || '').trim(),
      ...center(el),
    }));
    const nearest = (zone: string) => {
      const target = document.querySelector(`[data-testid="shot-zone-${zone}"]`);
      if (!target) return null;
      const point = center(target);
      let best: (typeof labels)[number] | null = null;
      let bestDist = Infinity;
      for (const label of labels) {
        const dist = Math.hypot(label.x - point.x, label.y - point.y);
        if (dist < bestDist) {
          bestDist = dist;
          best = label;
        }
      }
      return { zone, x: point.x, label: best?.text ?? null, labelZone: best?.zone ?? null };
    };
    return {
      inverted: document.querySelector('[data-testid="live-scout-court"]')?.getAttribute('data-sides-inverted'),
      leftGoal: document.querySelector('[data-testid="court-goal-left"]')?.textContent?.trim() ?? null,
      rightGoal: document.querySelector('[data-testid="court-goal-right"]')?.textContent?.trim() ?? null,
      areaAdv: nearest('AREA_ADV'),
      areaDef: nearest('AREA_DEF'),
    };
  });
}

test.describe('rótulos da quadra desktop', () => {
  test.skip(!local, 'mede só o harness local /dev/coleta');

  test('a área ao lado do gol adversário mostra Área adv. no 1º e no 2º tempo', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/dev/coleta');
    const refuse = page.getByRole('button', { name: 'Recusar' });
    if (await refuse.isVisible().catch(() => false)) await refuse.click();
    await page.getByTestId('live-scout-court-face').waitFor();
    const resume = page.getByTestId('clock-continue');
    if (await resume.isVisible().catch(() => false)) await resume.click();

    const firstHalf = await nearestLabels(page);
    expect(firstHalf.leftGoal).toBe('NOSSO GOL');
    expect(firstHalf.rightGoal).toBe('GOL ADVERSÁRIO');
    expect(firstHalf.areaAdv?.x ?? 0).toBeGreaterThan(firstHalf.areaDef?.x ?? 0);
    expect(firstHalf.areaAdv?.labelZone).toBe('AREA_ADV');
    expect(firstHalf.areaAdv?.label).toMatch(/área adv/i);
    expect(firstHalf.areaDef?.labelZone).toBe('AREA_DEF');
    const labelStroke = await page.locator('[data-testid="court-zone-labels"] text').first().getAttribute('stroke');
    expect(labelStroke).toBe('#04140c');
    await expect(page.locator('[data-testid="court-zone-labels"] text', { hasText: 'Centro' })).toBeVisible();
    await expect(page.locator('[data-testid="court-zone-labels"] text', { hasText: 'Faixa at.' })).toBeVisible();
    await expect(page.locator('[data-testid="court-zone-labels"] text', { hasText: '10 m adv.' })).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await page.setViewportSize({ width: 1920, height: 1072 });
    await page.getByTestId('court-goal-left').waitFor();
    const afterMobile = await nearestLabels(page);
    expect(afterMobile.areaAdv?.labelZone).toBe('AREA_ADV');
    expect(afterMobile.areaDef?.labelZone).toBe('AREA_DEF');

    await page.getByTestId('clock-end-first-half').click();
    await page.getByTestId('clock-end-first-half-confirm').click();
    const intervalResume = page.getByRole('button', { name: /Retomar após o intervalo/i });
    if (await intervalResume.isVisible().catch(() => false)) await intervalResume.click();
    else await page.getByTestId('clock-start-second-half').click();
    await expect(page.getByTestId('clock-state')).toHaveText(/SEGUNDO TEMPO/);

    const secondHalf = await nearestLabels(page);
    expect(secondHalf.inverted).toBe('true');
    expect(secondHalf.leftGoal).toBe('GOL ADVERSÁRIO');
    expect(secondHalf.rightGoal).toBe('NOSSO GOL');
    expect(secondHalf.areaAdv?.x ?? 0).toBeLessThan(secondHalf.areaDef?.x ?? 0);
    expect(secondHalf.areaAdv?.labelZone).toBe('AREA_ADV');
    expect(secondHalf.areaDef?.labelZone).toBe('AREA_DEF');
  });
});
