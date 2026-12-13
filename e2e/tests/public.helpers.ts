import type { Page } from '@playwright/test';

/** Turnstile ne peut pas être joint en test : on fournit un faux script (l'API tourne avec TURNSTILE_BYPASS). */
export async function fakeTurnstile(page: Page) {
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: "window.turnstile = { render(el, o){ o.callback('TEST-TOKEN'); return 'w1'; }, reset(){}, remove(){} };",
    }),
  );
}

export async function pickCombo(page: Page, testid: string, query: string) {
  await page.click(`[data-testid=${testid}]`);
  await page.fill(`[data-testid=${testid}]`, query);
  await page.keyboard.press('Enter');
}

export const next = (page: Page) => page.click('[data-testid=btn-next]');

export async function fillStep1(page: Page, email: string, name = 'Marie Kabila') {
  await page.fill('[data-testid=field-fullName]', name);
  await page.fill('[data-testid=field-email]', email);
  await pickCombo(page, 'field-country', 'kinshasa');
  await page.fill('[data-testid=field-city]', 'Beni');
  await page.fill('[data-testid=field-whatsapp]', '970 212 187');
}

/** Parcourt les étapes 2 à 6 jusqu'au récapitulatif. */
export async function fillRest(page: Page, rep: 'no' | 'yes_city' = 'no') {
  await page.check('[data-testid=profession-student]');
  await next(page);
  await page.check('[data-testid=interests-reading]');
  await page.check('[data-testid=interests-technology]');
  await next(page);
  await page.check('[data-testid=motivations-confidence]');
  await page.check('[data-testid=motivations-network]');
  await page.check('[data-testid=mainObjective-start_business]');
  await page.check('[data-testid=experienceLevel-beginner]');
  await page.check('[data-testid=weeklyAvailability-h2_5]');
  await page.fill('[data-testid=field-twelveMonthGoal]', 'Je veux apprendre à créer ma petite entreprise.');
  await next(page);
  await page.locator('[data-testid=program-business_entrepreneurship]').check({ force: true });
  await page.locator('[data-testid=program-digital_technology]').check({ force: true });
  await next(page);
  await page.check('[data-testid=participationTypes-learner]');
  await page.check('[data-testid=engagementLevel-regular]');
  await page.check(`[data-testid=representationInterest-${rep}]`);
  if (rep === 'yes_city') {
    await page.fill('[data-testid=field-representationCity]', 'Beni');
    await page.fill('[data-testid=field-representationMotivation]', 'Je crois en la communauté.');
    await page.fill('[data-testid=field-representationExperience]', 'Association de quartier.');
    await page.fill('[data-testid=field-representationContribution]', 'Organiser des rencontres.');
  }
  await next(page);
}

export async function acceptConsents(page: Page) {
  for (const c of ['termsAccepted', 'privacyAccepted', 'dataProcessingAccepted', 'ageConfirmed']) {
    await page.check(`[data-testid=consent-${c}]`);
  }
}
