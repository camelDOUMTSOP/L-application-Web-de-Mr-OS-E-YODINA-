import type { AdminRole } from '@yodina/shared';

/** Bindings, variables et secrets du Worker. */
export interface Env {
  DB: D1Database;
  /** Limiteur Workers (optionnel en local). */
  RATE_LIMITER?: RateLimit;

  ENVIRONMENT: 'development' | 'test' | 'staging' | 'production';
  PUBLIC_SITE_URL: string;
  ADMIN_SITE_URL: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  EMAIL_FROM: string;
  EMAIL_REPLY_TO?: string;
  CONTACT_NOTIFY_EMAIL?: string;

  // Secrets
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  /** Clé HMAC (jetons marketing). */
  APP_SECRET: string;

  // Développement / tests uniquement (ignorés en production)
  TURNSTILE_BYPASS?: string;
  DEV_ADMIN_EMAIL?: string;
}

export interface AdminContext {
  id: string;
  email: string;
  displayName: string | null;
  role: AdminRole;
}

export type AppBindings = {
  Bindings: Env;
  Variables: { admin: AdminContext };
};

export const isProduction = (env: Env) => env.ENVIRONMENT === 'production';
