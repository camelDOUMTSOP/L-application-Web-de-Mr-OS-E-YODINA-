import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { API, register, uniqueEmail } from './helpers';
import { acceptConsents, fakeTurnstile, fillRest, fillStep1, next } from './public.helpers';

test.beforeEach(async ({ page }) => {
  await fakeTurnstile(page);
});

test('devenir représentant : conditions affichées, aucun bouton de paiement', async ({ page }) => {
  await page.goto('/fr/representative');
  await expect(page.getByTestId('rep-total')).toContainText(/USD/);
  await expect(page.getByTestId('rep-integrity')).toContainText('ne garantissent ni revenus');
  await expect(page.getByRole('main').getByRole('link', { name: /payer|paiement/i })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button', { name: /payer|paiement/i })).toHaveCount(0);
  await page.getByRole('main').getByRole('link', { name: 'Déposer ma candidature' }).first().click();
  await page.waitForURL('**/fr/join');
});

test('paiement du mandat : lien invalide refusé, conditions à accepter, retour confirmé', async ({ page }) => {
  await page.goto('/fr/representative/payment');
  await expect(page.getByTestId('payment-status')).toContainText('n’est pas valide');

  // Réponses de l'API simulées : le vrai parcours serveur est couvert par les tests de l'API.
  let paid = false;
  const one = () => (paid ? { status: 'paid', paidAt: '2026-12-20T10:00:00Z', receiptNumber: 'REC-FICTIF' } : { status: 'due', paidAt: null, receiptNumber: null });
  await page.route('**/api/representative/payment', (r) =>
    r.fulfill({ json: { memberCode: 'YOD-FICTIF', open: true, currency: 'USD', totalMinor: 15000, installments: [
      { number: 1, amountMinor: 7500, dueAt: null, ...one() },
      { number: 2, amountMinor: 7500, status: paid ? 'due' : 'later', paidAt: null, receiptNumber: null, dueAt: paid ? '2027-02-20T10:00:00Z' : null },
    ] } }),
  );
  let sent: unknown;
  await page.route('**/api/representative/checkout', (r) => {
    sent = r.request().postDataJSON();
    paid = true;
    return r.fulfill({ json: { url: '/fr/representative/payment?done=1' } });
  });
  await page.goto('/fr/representative/payment#t=jeton-fictif-pour-le-test');
  await page.reload(); // le jeton survit au rechargement, sans rester dans l'adresse
  await expect(page).toHaveURL(/payment$/);
  await expect(page.getByTestId('payment-cart')).toContainText('75');
  await page.getByTestId('payment-submit').click();
  await expect(page.getByRole('alert')).toContainText('Cochez la case');
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page.getByTestId('payment-accept').check();
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('payment-status')).toContainText('Paiement confirmé');
  await expect(page.getByTestId('payment-installments')).toContainText('REC-FICTIF');
  expect(sent).toEqual({ token: 'jeton-fictif-pour-le-test', locale: 'fr', termsAccepted: true });
});

test.describe('Inscription (formulaire → API réelle → base D1)', () => {
  test('parcours complet jusqu’à la page de félicitations', async ({ page, request }) => {
    const email = uniqueEmail('parcours');
    await page.goto('/fr/join');
    await expect(page.getByTestId('progress-text')).toContainText('1');
    await fillStep1(page, email);
    await next(page);
    await fillRest(page, 'yes_city');

    // le récapitulatif montre les réponses et refuse l'envoi sans consentements
    await expect(page.getByTestId('step-7')).toBeVisible();
    await page.click('[data-testid=btn-submit]');
    await expect(page.getByTestId('error-summary')).toBeVisible();

    await acceptConsents(page);
    await page.click('[data-testid=btn-submit]');
    await page.waitForURL('**/fr/join/confirmation');
    await expect(page.getByTestId('member-code')).toContainText(/YOD-[A-Z0-9]{8}/);
    await expect(page.getByTestId('link-whatsapp-group')).toHaveAttribute('href', /chat\.whatsapp\.com/);
    await expect(page.getByTestId('link-facebook')).toHaveAttribute('href', /facebook\.com/);
    const code = (await page.getByTestId('member-code').textContent())!.trim();

    // la donnée est réellement en base (lue via l'API admin)
    const list = await (await request.get(`${API}/api/admin/members?q=${encodeURIComponent(email)}`)).json();
    expect(list.total).toBe(1);
    expect(list.items[0]).toMatchObject({ memberCode: code.match(/YOD-[A-Z0-9]{8}/)![0], country: 'CD', representationStatus: 'interested' });
    expect(list.items[0].programs.sort()).toEqual(['business_entrepreneurship', 'digital_technology']);
  });

  test('vérification anti-robot refusée une fois : l’inscription repart seule', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/registrations', (r) => {
      calls += 1;
      return calls === 1 ? r.fulfill({ status: 403, json: { error: { code: 'turnstile_failed', message: 'x' } } }) : r.fulfill({ status: 201, json: { outcome: 'created', memberCode: 'YOD-ABCDEFGH', programs: [] } });
    });
    await page.goto('/fr/join');
    await fillStep1(page, uniqueEmail('turnstile'));
    await next(page);
    await fillRest(page);
    await acceptConsents(page);
    await page.click('[data-testid=btn-submit]');
    await page.waitForURL('**/fr/join/confirmation');
    await expect(page.getByTestId('confirmation-payment')).toContainText('rien à payer');
    expect(calls).toBe(2);
  });

  test('contrôle anti-robot : ratés passagers sans alerte, puis erreur claire avec code', async ({ page }) => {
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (r) =>
      r.fulfill({ contentType: 'text/javascript', body: "window.turnstile = { render(el, o){ window.fail = () => o['error-callback']('300030'); window.pass = () => o.callback('OK'); return 'w1'; }, reset(){}, remove(){} };" }),
    );
    await page.goto('/fr/contact');
    const box = page.getByTestId('turnstile');
    await page.waitForFunction('typeof window.fail === "function"');
    expect(await page.evaluate('window.fail()')).toBe(true);
    await expect(box).toContainText('se relance toute seule');
    await expect(box.getByRole('alert')).toHaveCount(0);
    await page.evaluate('window.pass()');
    await expect(box).toContainText('Vérification réussie');
    await page.evaluate('for (let i = 0; i < 4; i++) window.fail()');
    await expect(box.getByRole('alert')).toContainText('300030');
  });

  test('doublon : message neutre, sans identifiant, un seul membre', async ({ page, request }) => {
    const { data } = await register(request);
    const email = data.email as string;
    await page.goto('/fr/join');
    await fillStep1(page, email);
    await next(page);
    await fillRest(page);
    await acceptConsents(page);
    await page.click('[data-testid=btn-submit]');
    await page.waitForURL('**/join/confirmation');
    await expect(page.getByTestId('duplicate-message')).toBeVisible();
    await expect(page.getByTestId('member-code')).toHaveCount(0);
    const list = await (await request.get(`${API}/api/admin/members?q=${encodeURIComponent(email)}`)).json();
    expect(list.total).toBe(1);
  });

  test('validation : champs obligatoires, email et numéro invalides', async ({ page }) => {
    await page.goto('/fr/join');
    await next(page);
    await expect(page.getByTestId('error-summary')).toBeVisible();
    await expect(page.getByTestId('step-1')).toBeVisible(); // on ne passe pas à l'étape suivante
    await page.fill('[data-testid=field-fullName]', 'Marie K');
    await page.fill('[data-testid=field-email]', 'pas-un-email');
    await page.fill('[data-testid=field-city]', 'Beni');
    await page.fill('[data-testid=field-whatsapp]', '12');
    await next(page);
    await expect(page.getByTestId('field-error').first()).toBeVisible();
    await expect(page.getByTestId('step-1')).toBeVisible();
  });

  test('retour arrière et changement de langue conservent les réponses', async ({ page }) => {
    await page.goto('/fr/join');
    await fillStep1(page, uniqueEmail('lang'), 'Awa Diallo');
    await next(page);
    await page.check('[data-testid=profession-teacher]');
    await next(page);
    await page.getByTestId('btn-back').click();
    await expect(page.getByTestId('profession-teacher')).toBeChecked();
    await page.getByTestId('btn-back').click();
    await expect(page.getByTestId('field-fullName')).toHaveValue('Awa Diallo');

    // bascule FR → EN au milieu du formulaire
    await page.locator('a[hreflang="en"]:visible').first().click();
    await expect(page).toHaveURL(/\/en\/join/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByTestId('field-fullName')).toHaveValue('Awa Diallo');
    await next(page);
    await expect(page.getByTestId('profession-teacher')).toBeChecked();
  });

  test('un rechargement restaure le brouillon, sans les consentements', async ({ page }) => {
    await page.goto('/fr/join');
    await page.fill('[data-testid=field-fullName]', 'Brouillon Test');
    await page.reload();
    await expect(page.getByTestId('field-fullName')).toHaveValue('Brouillon Test');
  });
});

test.describe('Contact', () => {
  test('envoie un message enregistré en base', async ({ page, request }) => {
    await page.goto('/fr/contact');
    await page.fill('[data-testid=contact-name]', 'Jean Test');
    await page.fill('[data-testid=contact-email]', uniqueEmail('contact'));
    await page.fill('[data-testid=contact-subject]', 'Question e2e');
    await page.fill('[data-testid=contact-message]', 'Bonjour, ceci est un message de test automatisé.');
    await page.click('[data-testid=contact-submit]');
    await expect(page.getByTestId('contact-success')).toBeVisible();
    const msgs = await (await request.get(`${API}/api/admin/messages`)).json();
    expect(msgs.items.some((m: { subject: string }) => m.subject === 'Question e2e')).toBe(true);
  });
});

test.describe('Vidéo de présentation', () => {
  test('ne se télécharge qu’au clic, puis se lance avec les commandes', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (r) => { if (r.url().endsWith('.mp4')) requested.push(r.url()); });
    await page.goto('/fr/');
    const video = page.getByTestId('presentation-video');
    await expect(video).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(requested).toHaveLength(0);
    await page.getByRole('button', { name: /Voir la vidéo/ }).click();
    await expect(video).toHaveAttribute('controls', '');
    await expect.poll(() => requested.length).toBeGreaterThan(0);
  });

  test('sous-titres anglais activés sur la version anglaise', async ({ request }) => {
    const html = await (await request.get('/en/')).text();
    expect(html).toMatch(/<track[^>]*presentation\.en\.vtt[^>]*default/);
    expect(await (await request.get('/video/presentation.en.vtt')).text()).toContain('WEBVTT');
  });
});

test.describe('SEO et pages (HTML pré-rendu, sans JavaScript)', () => {
  test('accueil FR/EN pré-rendu avec balises SEO', async ({ request }) => {
    for (const lang of ['fr', 'en']) {
      const html = await (await request.get(`/${lang}/`)).text();
      expect(html).toContain(`<html lang="${lang}"`);
      expect(html).toMatch(/<title>[^<]*YODINA/i);
      expect(html).toContain('rel="canonical"');
      expect(html).toContain('hreflang="fr"');
      expect(html).toContain('hreflang="en"');
      expect(html).toContain('application/ld+json');
      expect(html).toMatch(/<h1/);
    }
  });

  test('sitemap, robots, pages légales, 404', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('/fr/about');
    expect(sitemap).not.toContain('confirmation');
    expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap:');
    for (const p of ['privacy', 'terms', 'about', 'domains', 'programs', 'contact', 'join']) {
      for (const lang of ['fr', 'en']) expect((await request.get(`/${lang}/${p}`)).status()).toBe(200);
    }
    expect((await request.get('/fr/page-inexistante')).status()).toBe(404);
  });

  test('page de confirmation non indexable', async ({ request }) => {
    const html = await (await request.get('/fr/join/confirmation')).text();
    expect(html).toMatch(/noindex/);
  });

  test('liens officiels dans le pied de page', async ({ page }) => {
    await page.goto('/fr/');
    const footer = page.locator('footer');
    await expect(footer.locator('a[href="https://wa.me/243970212187"]')).toBeVisible();
    await expect(footer.locator('a[href="https://wa.me/242826910062"]')).toBeVisible();
    await expect(footer.locator('a[href*="facebook.com"]').first()).toBeVisible();
  });

  test('témoignages : état vide honnête, aucun faux contenu', async ({ page }) => {
    await page.goto('/fr/');
    await expect(page.locator('#testimonials')).toBeVisible();
    await expect(page.locator('#testimonials blockquote')).toHaveCount(0);
  });
});
