import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fakeTurnstile } from './public.helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const path of ['/fr/', '/en/', '/fr/about', '/fr/domains', '/fr/programs', '/fr/representative', '/fr/contact', '/fr/join', '/fr/privacy', '/en/terms']) {
  test(`accessibilité WCAG 2.2 AA : ${path}`, async ({ page }) => {
    await fakeTurnstile(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    // Contenu à apparition progressive : on l'affiche entièrement avant de mesurer les contrastes.
    await page.evaluate(() =>
      document.querySelectorAll('[data-reveal], [data-reveal-group] > *, [data-type]').forEach((el) => el.classList.add('is-revealed')),
    );
    await page.waitForTimeout(2500);
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  });
}

/** Faux Turnstile aux dimensions réelles du widget Cloudflare (flexible : 300 px minimum, compact : 150 px). */
async function sizedTurnstile(page: Page) {
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = { render(el, o){ const f = document.createElement('div');
        f.style.cssText = o.size === 'compact' ? 'width:150px;height:140px' : 'min-width:300px;width:100%;height:65px';
        el.appendChild(f); return 'w1'; }, reset(){}, remove(){} };`,
    }),
  );
}

for (const path of ['/fr/', '/fr/about', '/fr/domains', '/fr/programs', '/fr/representative', '/en/representative', '/fr/representative/payment', '/fr/contact', '/fr/join', '/en/contact', '/en/join', '/fr/privacy']) {
  test(`pas de débordement horizontal : ${path}`, async ({ page }) => {
    await sizedTurnstile(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    // On retire le filet de sécurité (overflow-x: clip) pour voir un vrai dépassement de contenu.
    const overflow = await page.evaluate(() => {
      document.documentElement.style.overflowX = 'visible';
      document.body.style.overflowX = 'visible';
      return document.documentElement.scrollWidth - document.documentElement.clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
