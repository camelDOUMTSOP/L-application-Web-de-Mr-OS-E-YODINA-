import type { MiddlewareHandler } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { AppBindings, Env } from '../env';
import { HttpError, tooManyRequests } from '../lib/errors';
import { log } from '../lib/logger';

const MAX_BODY_BYTES = 64 * 1024;

export const apiSecureHeaders = secureHeaders({
  contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  strictTransportSecurity: 'max-age=63072000; includeSubDomains; preload',
  referrerPolicy: 'no-referrer',
  xContentTypeOptions: 'nosniff',
  crossOriginResourcePolicy: 'same-origin',
});

/** Réponses d'API jamais mises en cache (sauf indication contraire par la route). */
export const noStore: MiddlewareHandler<AppBindings> = async (c, next) => {
  await next();
  if (!c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', 'no-store');
};

export function allowedOrigins(env: Env): Set<string> {
  const set = new Set<string>();
  for (const u of [env.PUBLIC_SITE_URL, env.ADMIN_SITE_URL]) {
    try {
      set.add(new URL(u).origin);
    } catch {
      /* configuration invalide : ignorée */
    }
  }
  if (env.ENVIRONMENT !== 'production') {
    for (const o of ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173', 'http://localhost:4174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174']) set.add(o);
  }
  return set;
}

/**
 * Protection CSRF des écritures : requête JSON (hors formulaire HTML classique) provenant
 * d'une origine autorisée. Les requêtes sans en-tête Origin sont refusées.
 */
export const requireTrustedWrite: MiddlewareHandler<AppBindings> = async (c, next) => {
  const method = c.req.method;
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
  const origin = c.req.header('Origin');
  if (!origin || !allowedOrigins(c.env).has(origin)) throw new HttpError(403, 'bad_origin', 'Forbidden');
  const len = Number(c.req.header('Content-Length') ?? '0');
  if (len > MAX_BODY_BYTES) throw new HttpError(413, 'payload_too_large', 'Payload too large');
  if (len > 0 && !(c.req.header('Content-Type') ?? '').toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'JSON required');
  }
  return next();
};

/** Limitation par IP et par route via le binding Workers Rate Limiting. */
export const rateLimit = (name: string): MiddlewareHandler<AppBindings> => async (c, next) => {
  const limiter = c.env.RATE_LIMITER;
  if (!limiter) {
    if (c.env.ENVIRONMENT === 'production') log.error('rate_limiter_missing');
    return next();
  }
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';
  const { success } = await limiter.limit({ key: `${name}:${ip}` });
  if (!success) throw tooManyRequests();
  return next();
};

/** Lit et parse le JSON du corps (taille bornée), sinon 400. */
export async function readJson(c: { req: { text(): Promise<string> } }): Promise<unknown> {
  const raw = await c.req.text();
  if (raw.length > MAX_BODY_BYTES) throw new HttpError(413, 'payload_too_large', 'Payload too large');
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'invalid_json', 'Invalid JSON');
  }
}
