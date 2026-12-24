import type { Env } from '../env';
import { HttpError } from '../lib/errors';
import { log } from '../lib/logger';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Vérifie un jeton Turnstile côté serveur. Lève 403 `turnstile_failed` en cas d'échec.
 * L'adresse IP n'est pas transmise (paramètre facultatif) : sur un réseau mobile, elle peut changer entre
 * la vérification et l'envoi (IPv4/IPv6). Le jeton reste à usage unique et lié à notre site.
 */
export async function verifyTurnstile(env: Env, token: string): Promise<void> {
  // Contournement réservé au développement / aux tests : jamais en production.
  if (env.TURNSTILE_BYPASS === 'true' && env.ENVIRONMENT !== 'production') return;
  if (!env.TURNSTILE_SECRET_KEY) {
    log.error('turnstile_secret_missing');
    throw new HttpError(503, 'service_unavailable', 'Service unavailable');
  }
  // La même clé d'idempotence permet de redemander le résultat du même jeton après une panne réseau.
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token, idempotency_key: crypto.randomUUID() });
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(VERIFY_URL, { method: 'POST', body });
      const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
      if (data.success === true) return;
      const codes = data['error-codes'] ?? [];
      if (!codes.includes('internal-error')) {
        // Codes techniques de Cloudflare uniquement : aucune donnée personnelle.
        log.warn('turnstile_rejected', { codes });
        throw new HttpError(403, 'turnstile_failed', 'Captcha verification failed');
      }
    } catch (e) {
      if (e instanceof HttpError) throw e;
    }
    if (attempt >= 2) {
      log.error('turnstile_unreachable');
      throw new HttpError(503, 'service_unavailable', 'Service unavailable');
    }
  }
}
