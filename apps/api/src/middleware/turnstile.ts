import type { Env } from '../env';
import { HttpError } from '../lib/errors';
import { log } from '../lib/logger';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Vérifie un jeton Turnstile côté serveur. Lève 403 `turnstile_failed` en cas d'échec. */
export async function verifyTurnstile(env: Env, token: string, ip?: string): Promise<void> {
  // Contournement réservé au développement / aux tests : jamais en production.
  if (env.TURNSTILE_BYPASS === 'true' && env.ENVIRONMENT !== 'production') return;
  if (!env.TURNSTILE_SECRET_KEY) {
    log.error('turnstile_secret_missing');
    throw new HttpError(503, 'service_unavailable', 'Service unavailable');
  }
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ip) body.set('remoteip', ip);
  let ok: boolean;
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body });
    const data = (await res.json()) as { success?: boolean };
    ok = data.success === true;
  } catch {
    log.error('turnstile_unreachable');
    throw new HttpError(503, 'service_unavailable', 'Service unavailable');
  }
  if (!ok) throw new HttpError(403, 'turnstile_failed', 'Captcha verification failed');
}
