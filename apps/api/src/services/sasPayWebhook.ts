import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Vérification des notifications SasPay (webhooks).
 * Signature : HMAC-SHA256 hexadécimal de `${timestamp}.${corpsBrut}`, avec le secret de signature du webhook.
 * Deux contrôles obligatoires : l'âge du timestamp (±5 min) et la signature en temps constant.
 * Ne jamais recalculer la signature sur un JSON re-sérialisé : seul le corps brut reçu fait foi.
 */

export const SASPAY_TOLERANCE_SECONDS = 300;

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: 'missing_headers' | 'timestamp_out_of_range' | 'bad_signature' };

export function verifySasPaySignature(input: {
  rawBody: string;
  signature: string | null | undefined;
  timestamp: string | null | undefined;
  secret: string;
  nowSeconds: number;
}): VerifyResult {
  const { rawBody, signature, timestamp, secret, nowSeconds } = input;
  if (!signature || !timestamp || !/^\d+$/.test(timestamp)) {
    return { ok: false, reason: 'missing_headers' };
  }
  if (Math.abs(nowSeconds - Number(timestamp)) > SASPAY_TOLERANCE_SECONDS) {
    return { ok: false, reason: 'timestamp_out_of_range' };
  }
  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  const a = Buffer.from(signature.toLowerCase());
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: 'bad_signature' };
  }
  return { ok: true };
}

/** Événements auxquels YODINA réagit en phase 2. Les autres sont ignorés (acquittés sans action). */
export const HANDLED_SASPAY_EVENTS = ['transaction.success', 'transaction.failed', 'transaction.cancelled'] as const;
export type HandledSasPayEvent = (typeof HANDLED_SASPAY_EVENTS)[number];

export function isHandledEvent(event: string): event is HandledSasPayEvent {
  return (HANDLED_SASPAY_EVENTS as readonly string[]).includes(event);
}
