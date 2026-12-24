import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { ADMIN_URL, register, uniqueEmail } from './helpers';
import { fakeTurnstile } from './public.helpers';

const HEADERS = { 'X-Requested-With': 'yodina-admin', Origin: ADMIN_URL };
const PAGES = ['', '/trainings', '/events', '/library', '/community', '/network', '/history', '/messages', '/payments', '/profile', '/representative'];

/** L'API limite les inscriptions (10 par minute et par adresse IP) : on patiente au lieu de contourner la limite. */
async function signUp(request: APIRequestContext, over: Record<string, unknown>) {
  await expect
    .poll(async () => (await register(request, over)).res.status(), { timeout: 70_000, intervals: [5_000] })
    .toBe(201);
}

async function memberId(request: APIRequestContext, email: string): Promise<string> {
  const list = (await (await request.get(`${ADMIN_URL}/api/admin/members?q=${encodeURIComponent(email)}`)).json()) as { items: { id: string }[] };
  return list.items[0]!.id;
}
async function enter(page: Page, request: APIRequestContext, id: string) {
  const { url } = (await (await request.post(`${ADMIN_URL}/api/admin/members/${id}/access-link`, { headers: HEADERS, data: {} })).json()) as { url: string };
  await page.goto(url);
  await page.getByTestId('login-enter').click();
  await expect(page.getByTestId('member-title')).toBeVisible();
  return url;
}
async function healthy(page: Page, label: string) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  const overflow = await page.evaluate(() => {
    document.documentElement.style.overflowX = document.body.style.overflowX = 'visible';
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  expect(overflow, label).toBeLessThanOrEqual(0);
}

test('espace membre : connexion demandée, e-mail simulé, lien à usage unique', async ({ page, request }) => {
  test.setTimeout(120_000);
  await fakeTurnstile(page);
  await page.goto('/fr/member/trainings');
  await expect(page.getByTestId('member-login')).toBeVisible();
  await page.getByTestId('login-email').fill('pas-un-email');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('field-error')).toBeVisible();
  await healthy(page, 'connexion');
  await page.getByTestId('login-email').fill('inconnu@example.test');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('login-sent')).toBeVisible();

  const email = uniqueEmail('member-login');
  await signUp(request, { email });
  const url = await enter(page, request, await memberId(request, email));
  await expect(page).toHaveURL(/\/member$/);
  await expect(page.getByTestId('member-pending')).toBeVisible();
  await page.goto('/fr/member/community');
  await expect(page.getByTestId('community-closed')).toBeVisible();
  await page.context().clearCookies();
  await page.goto('about:blank');
  await page.goto(url);
  await page.getByTestId('login-enter').click();
  await expect(page.getByRole('alert')).toContainText('n’est plus valable');
});

test('espace membre : formation, événement, message, discussion, réseau, représentant, administration', async ({ page, request, browser }) => {
  test.setTimeout(150_000);
  const stamp = Date.now();
  const emails = [uniqueEmail('member-a'), uniqueEmail('member-b')];
  const ids: string[] = [];
  for (const email of emails) {
    await signUp(request, { email, representationInterest: 'no' });
    const id = await memberId(request, email);
    await request.patch(`${ADMIN_URL}/api/admin/members/${id}`, { headers: HEADERS, data: { status: 'approved', ...(ids.length ? {} : { representationStatus: 'approved' }) } });
    ids.push(id);
  }

  // Administration : une formation et un événement créés dans l'interface.
  const adminPage = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await adminPage.goto(`${ADMIN_URL}/contents`);
  await adminPage.getByTestId('new-training').click();
  await adminPage.getByTestId('c-status').selectOption('published');
  await adminPage.getByTestId('c-save').click();
  await expect(adminPage.getByTestId('content-form').getByRole('alert').first()).toBeVisible();
  await adminPage.getByTestId('c-titleFr').fill(`Formation ${stamp}`);
  await adminPage.getByTestId('c-bodyFr').fill('Apprendre à prendre la parole.');
  await adminPage.getByTestId('lesson-title').fill('Respirer');
  await healthy(adminPage, 'admin contenu');
  await adminPage.getByTestId('c-save').click();
  await expect(adminPage.getByTestId('content-form')).toBeHidden();
  await adminPage.getByTestId('new-event').click();
  await adminPage.getByTestId('c-titleFr').fill(`Rencontre ${stamp}`);
  await adminPage.getByTestId('c-bodyFr').fill('Rencontre en ligne.');
  await adminPage.getByTestId('c-startsAt').fill('2090-05-10T18:00');
  await adminPage.getByTestId('c-url').fill('https://example.test/visio');
  await adminPage.getByTestId('c-status').selectOption('published');
  await adminPage.getByTestId('c-save').click();
  await expect(adminPage.getByTestId('contents-list')).toContainText(`Rencontre ${stamp}`);

  // Territoire du représentant.
  await adminPage.goto(`${ADMIN_URL}/representatives`);
  await adminPage.locator('li', { has: adminPage.locator(`a[href="/members/${ids[0]}"]`) }).getByTestId('rep-assign').click();
  await adminPage.getByTestId('rep-save').click();
  await expect(adminPage.getByTestId('live-region')).toContainText(/enregistr/i);

  // Le membre suit la formation, s'inscrit à l'événement et écrit à l'administration.
  await enter(page, request, ids[0]!);
  await expect(page.getByTestId('notifications')).toContainText(`Formation ${stamp}`);
  await page.goto('/fr/member/trainings');
  const training = page.getByTestId('training').filter({ hasText: `Formation ${stamp}` });
  await training.getByTestId('training-open').click();
  await training.getByTestId('lesson-done').click();
  await expect(training.getByTestId('training-completed')).toBeVisible();
  await page.goto('/fr/member/events');
  const event = page.getByTestId('event').filter({ hasText: `Rencontre ${stamp}` });
  await expect(event.locator('a[href="https://example.test/visio"]')).toHaveCount(0);
  await event.getByTestId('event-register').click();
  await expect(event.locator('a[href="https://example.test/visio"]')).toBeVisible();
  await page.goto('/fr/member/messages');
  await page.getByTestId('message-subject').fill(`Question ${stamp}`);
  await page.getByTestId('message-text').fill('Comment puis-je aider la communauté ?');
  await page.getByTestId('message-send').click();
  await expect(page.getByTestId('messages')).toContainText('En attente');

  // Règles, discussion, réseau.
  await page.goto('/fr/member/community');
  await page.getByTestId('field-displayName').fill('Amina');
  await page.getByTestId('rules-accept').check();
  await page.getByTestId('rules-enter').click();
  await page.getByTestId('post-body').fill(`Bonjour ${stamp}`);
  await page.getByTestId('post-send').click();
  await expect(page.getByTestId('threads')).toContainText(`Bonjour ${stamp}`);
  await page.goto('/fr/member/profile');
  await page.getByTestId('profile-directory').check();
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('member-feedback').first()).toContainText('enregistr');
  await page.goto('/fr/member/representative');
  await page.getByTestId('report-participants').fill('12');
  await page.getByTestId('report-activities').fill('Rencontre de quartier avec douze jeunes.');
  await page.getByTestId('report-send').click();
  await expect(page.getByTestId('reports')).toBeVisible();
  for (const p of PAGES) {
    await page.goto(`/fr/member${p}`);
    await expect(page.getByTestId('member-title')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await healthy(page, p || '/accueil');
  }

  // Second membre : il voit le nom choisi, jamais le nom complet ni l'e-mail ; il signale.
  const other = await (await browser.newContext()).newPage();
  await enter(other, request, ids[1]!);
  await other.goto('http://localhost:4173/en/member/community');
  await other.getByTestId('field-displayName').fill('Ben');
  await other.getByTestId('rules-accept').check();
  await other.getByTestId('rules-enter').click();
  const post = other.getByTestId('post').filter({ hasText: `Bonjour ${stamp}` });
  await expect(post).toContainText('Amina');
  await expect(post).toContainText('Official representative');
  await post.getByTestId('post-report').click();
  await expect(post.getByTestId('member-feedback')).toContainText('Thank you');
  await other.goto('http://localhost:4173/en/member/network');
  await expect(other.getByTestId('directory')).toContainText('Amina');
  expect(await other.content()).not.toContain(emails[0]!);

  // Administration : réponse et modération.
  await adminPage.goto(`${ADMIN_URL}/messages`);
  await adminPage.getByRole('button', { name: new RegExp(`Question ${stamp}`) }).click();
  await adminPage.getByTestId('reply-text').fill('Merci, nous vous recontactons.');
  await adminPage.getByTestId('reply-send').click();
  await expect(adminPage.getByTestId('message-reply')).toBeVisible();
  await adminPage.goto(`${ADMIN_URL}/community`);
  await adminPage.getByTestId('reported-only').check();
  await adminPage.getByTestId('post-item').filter({ hasText: `Bonjour ${stamp}` }).getByTestId('post-hide').click();
  await expect(adminPage.getByTestId('live-region')).toContainText(/mis à jour/);
  for (const p of ['contents', 'community', 'representatives', `members/${ids[0]}`]) {
    await adminPage.goto(`${ADMIN_URL}/${p}`);
    await adminPage.waitForLoadState('networkidle');
    await healthy(adminPage, `admin ${p}`);
  }
  await page.goto('/fr/member/messages');
  await expect(page.getByTestId('messages')).toContainText('Merci, nous vous recontactons.');
  await page.goto('/fr/member/community');
  await expect(page.getByTestId('threads')).not.toContainText(`Bonjour ${stamp}`);
});
