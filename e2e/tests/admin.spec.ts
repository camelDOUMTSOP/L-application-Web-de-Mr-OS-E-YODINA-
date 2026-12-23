import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ADMIN_URL, register, uniqueEmail } from './helpers';

test.describe('Administration', () => {
  test('tableau de bord, recherche, fiche, changement de statut, export, audit', async ({ page, request }) => {
    const email = uniqueEmail('admin-flow');
    const name = `Membre Admin ${Date.now()}`;
    expect((await register(request, { email, fullName: name, country: 'FR', city: 'Lyon', profession: 'teacher' })).res.status()).toBe(201);

    await page.goto(`${ADMIN_URL}/`);
    await expect(page.getByTestId('admin-identity')).toBeVisible();
    await expect(page.getByTestId('admin-role')).toContainText(/owner|propri/i);
    await expect(page.getByTestId('kpi-total')).toBeVisible();
    await expect(page.getByTestId('recent-members')).toContainText(name);

    // recherche
    await page.goto(`${ADMIN_URL}/members`);
    await page.getByTestId('filter-q').fill(name);
    await expect(page.getByTestId('result-count')).toContainText('1');
    await page.getByText(name).first().click();

    // fiche + statut
    await expect(page.getByTestId('member-name')).toContainText(name);
    await expect(page.getByTestId('consents')).toBeVisible();
    await page.getByTestId('member-status').selectOption('approved');
    await page.getByTestId('member-save').click();
    await page.getByTestId('member-confirm').click();
    await expect(page.getByTestId('member-status')).toHaveValue('approved');

    // export CSV
    await page.goto(`${ADMIN_URL}/members?q=${encodeURIComponent(name)}`);
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-csv').click()]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    const path = await download.path();
    const { readFileSync } = await import('node:fs');
    const csv = readFileSync(path, 'utf8');
    expect(csv).toContain(name);
    expect(csv).toContain('Lyon');

    // audit
    await page.goto(`${ADMIN_URL}/audit`);
    await expect(page.getByTestId('audit-table')).toBeVisible();
    await expect(page.getByTestId('audit-row').first()).toBeVisible();
  });

  test('finances : prix enregistré, ouverture impossible sans SasPay, accessibilité', async ({ page }) => {
    await page.goto(`${ADMIN_URL}/`);
    await page.getByTestId('nav-finance').click();
    await expect(page.getByTestId('finance-counts')).toBeVisible();
    await expect(page.getByTestId('offer-enabled')).toBeDisabled();
    await page.getByTestId('offer-price').fill('abc');
    await page.getByTestId('offer-save').click();
    await expect(page.getByTestId('offer-card').getByRole('alert')).toBeVisible();
    await page.getByTestId('offer-price').fill('49,90');
    await page.getByTestId('offer-currency').selectOption('USD');
    await page.getByTestId('offer-save').click();
    await expect(page.getByTestId('live-region')).toContainText(/enregistr/i);
    await page.reload();
    await expect(page.getByTestId('offer-price')).toHaveValue('49.9');
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });

  test('bascule de langue de l’administration', async ({ page }) => {
    await page.goto(`${ADMIN_URL}/`);
    await page.getByTestId('lang-en').click();
    await expect(page.getByTestId('nav-members')).toContainText(/Members/i);
    await page.getByTestId('lang-fr').click();
    await expect(page.getByTestId('nav-members')).toContainText(/Membres/i);
  });

  test('page admin non indexable', async ({ request }) => {
    const robots = await request.get(`${ADMIN_URL}/robots.txt`);
    expect(await robots.text()).toContain('Disallow: /');
  });
});
