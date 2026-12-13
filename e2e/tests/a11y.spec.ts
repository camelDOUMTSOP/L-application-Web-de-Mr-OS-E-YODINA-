import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fakeTurnstile } from './public.helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const path of ['/fr/', '/en/', '/fr/about', '/fr/domains', '/fr/programs', '/fr/contact', '/fr/join', '/fr/privacy', '/en/terms']) {
  test(`accessibilité WCAG 2.2 AA : ${path}`, async ({ page }) => {
    await fakeTurnstile(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  });
}

test('pas de débordement horizontal', async ({ page }) => {
  await page.goto('/fr/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
