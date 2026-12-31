import { expect, test } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? '';
const local = /localhost|127\.0\.0\.1/.test(base);
const email = process.env.E2E_QA_EMAIL?.trim() ?? '';
const password = process.env.E2E_QA_PASSWORD?.trim() ?? '';
const sessionToken = process.env.E2E_QA_TOKEN?.trim() ?? '';
const apiOrigin = (process.env.E2E_API_ORIGIN ?? '').replace(/\/$/, '');

test.describe('voltar depois da análise', () => {
  test.skip(!local || !apiOrigin || ((!email || !password) && !sessionToken), 'precisa do app local e da conta de QA');

  test('Voltar da partida finalizada abre a lista e não oferece iniciar o scout', async ({ page, request }) => {
    await page.addInitScript((token) => {
      localStorage.setItem('scout21_consent_v1', 'denied');
      if (token) localStorage.setItem('token', token);
    }, sessionToken);
    if (sessionToken) {
      await page.goto('/dashboard');
      await page.getByTestId('nav-dados-jogo').waitFor({ timeout: 20_000 });
    } else {
      await page.goto('/login');
      await page.getByTestId('login-email').fill(email);
      await page.getByTestId('login-password').fill(password);
      await page.getByTestId('login-submit').click();
      await page.waitForURL(/\/dashboard/, { timeout: 20_000 });
    }

    const token = sessionToken || await page.evaluate(() => localStorage.getItem('token') || '');
    const created = await request.post(`${apiOrigin}/api/matches`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { opponent: 'Rival Voltar E2E', date: '2026-12-31', competition: 'QA LOCAL', status: 'disponivel' },
    });
    expect(created.ok()).toBeTruthy();
    const body = await created.json();
    const matchId = String(body?.data?.id || body?.id || '');
    expect(matchId).not.toBe('');

    try {
      await page.goto('/dashboard');
      const news = page.getByRole('dialog', { name: /insights de futsal/i });
      if (await news.isVisible().catch(() => false)) await news.getByRole('button', { name: 'Fechar' }).click();
      await page.getByTestId('nav-dados-jogo').click();
      await page.getByTestId('match-card').filter({ hasText: 'Rival Voltar E2E' }).click();
      await page.getByTestId('prep-select-all').click();
      await page.getByTestId('prep-select-default-lineup').click();
      await page.getByTestId('prep-ball-us').click();
      await page.getByTestId('prep-start-scout').click();
      await page.waitForURL(/\/scout-realtime$/, { timeout: 20_000 });
      await page.getByTestId('live-scout-court-face').waitFor();
      await page.getByTestId('clock-start').click();
      await page.getByTestId('clock-end-first-half').click();
      await page.getByTestId('clock-end-first-half-confirm').click();
      const resumeHalf = page.getByRole('button', { name: /Retomar após o intervalo/i });
      if (await resumeHalf.isVisible().catch(() => false)) await resumeHalf.click();
      else await page.getByTestId('clock-start-second-half').click();
      await page.getByTestId('clock-end-match').click();
      await page.getByTestId('end-match-confirm').click();
      await page.getByRole('button', { name: /Finalizar coleta/i }).first().click();
      const confirm = page.getByTestId('finalize-collection-confirm');
      if (await confirm.isVisible().catch(() => false)) await confirm.click();
      await page.waitForURL(new RegExp(`/dashboard/partida/${matchId}`), { timeout: 20_000 });
      await expect(page.getByText(/ANÁLISE DA PARTIDA/i)).toBeVisible();

      await page.goBack();
      await expect(page).toHaveURL(/\/dashboard\/?$/);
      await expect(page.getByTestId('match-card').first()).toBeVisible();
      await expect(page.getByRole('button', { name: /Iniciar Scout da Partida/i })).toHaveCount(0);
      await expect(page.getByText('Preparação da Partida')).toHaveCount(0);
    } finally {
      await request.delete(`${apiOrigin}/api/matches/${matchId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });
});
