import { join, resolve } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import { app } from '../src/index';
import type { Env } from '../src/env';

export const ORIGIN = 'http://localhost:5173';

export const baseEnv = (db: D1Database, over: Partial<Env> = {}): Env => ({
  DB: db,
  ENVIRONMENT: 'test',
  PUBLIC_SITE_URL: ORIGIN,
  ADMIN_SITE_URL: 'http://localhost:5174',
  EMAIL_FROM: 'YODINA <noreply@example.test>',
  APP_SECRET: 'test-secret-0123456789abcdef0123456789',
  TURNSTILE_BYPASS: 'true',
  RESEND_API_KEY: 're_test',
  CONTACT_NOTIFY_EMAIL: 'admin@example.test',
  ...over,
});

export async function createDb() {
  // Bindings locaux (D1 réel via workerd/miniflare) lus depuis wrangler.jsonc, sur la base migrée.
  const proxy = await getPlatformProxy<{ DB: D1Database }>({
    configPath: resolve(__dirname, '../wrangler.jsonc'),
    persist: { path: join(process.env.YODINA_TEST_D1_DIR!, 'v3') },
  });
  return { mf: { dispose: proxy.dispose }, db: proxy.env.DB };
}

export const ctx = () => {
  const pending: Promise<unknown>[] = [];
  return {
    waitUntil: (p: Promise<unknown>) => void pending.push(p),
    passThroughOnException() {},
    flush: () => Promise.all(pending),
  } as unknown as ExecutionContext & { flush: () => Promise<unknown> };
};

export async function call(
  env: Env,
  path: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string>; origin?: string | null } = {},
) {
  const headers: Record<string, string> = { ...init.headers };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (init.origin !== null) headers.Origin = init.origin ?? ORIGIN;
  const c = ctx();
  const res = await app.fetch(
    new Request(`https://api.test${path}`, {
      method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    }),
    env,
    c,
  );
  await c.flush();
  return res;
}

export const validRegistration = (over: Record<string, unknown> = {}) => ({
  fullName: 'Awa Diallo',
  email: 'awa@example.test',
  country: 'CD',
  city: 'Beni',
  whatsapp: '+243970212187',
  profession: 'student',
  interests: ['reading', 'technology'],
  motivations: ['confidence'],
  mainObjective: 'confidence',
  experienceLevel: 'beginner',
  weeklyAvailability: 'h2_5',
  twelveMonthGoal: 'Apprendre à créer mon activité.',
  programs: ['personal_development', 'digital_technology'],
  participationTypes: ['learner', 'volunteer'],
  engagementLevel: 'regular',
  representationInterest: 'no',
  termsAccepted: true,
  privacyAccepted: true,
  dataProcessingAccepted: true,
  ageConfirmed: true,
  marketingConsent: false,
  locale: 'fr',
  turnstileToken: 'tok',
  ...over,
});
