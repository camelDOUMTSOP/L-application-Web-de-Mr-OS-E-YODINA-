import type { APIRequestContext } from '@playwright/test';

export const API = 'http://localhost:8787';
export const WEB_ORIGIN = 'http://localhost:4173';
export const ADMIN_URL = 'http://localhost:4174';

export const uniqueEmail = (tag = 'e2e') => `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;

export const registrationPayload = (over: Record<string, unknown> = {}) => ({
  fullName: 'Testeur E2E',
  email: uniqueEmail(),
  country: 'CD',
  city: 'Beni',
  whatsapp: '+243970212187',
  profession: 'student',
  interests: ['reading'],
  motivations: ['confidence'],
  mainObjective: 'confidence',
  experienceLevel: 'beginner',
  weeklyAvailability: 'h2_5',
  twelveMonthGoal: 'Apprendre et créer mon activité.',
  programs: ['personal_development'],
  participationTypes: ['learner'],
  engagementLevel: 'regular',
  representationInterest: 'no',
  termsAccepted: true,
  privacyAccepted: true,
  dataProcessingAccepted: true,
  ageConfirmed: true,
  marketingConsent: false,
  locale: 'fr',
  turnstileToken: 'e2e',
  ...over,
});

/** Crée une inscription via l'API réelle (comme le ferait le formulaire). */
export async function register(request: APIRequestContext, over: Record<string, unknown> = {}) {
  const data = registrationPayload(over);
  const res = await request.post(`${API}/api/registrations`, { data, headers: { Origin: WEB_ORIGIN } });
  return { data, res };
}
