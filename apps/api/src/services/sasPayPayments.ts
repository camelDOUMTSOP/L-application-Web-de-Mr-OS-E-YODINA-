import type { Env } from '../env';
import { isHandledEvent, verifySasPaySignature } from './sasPayWebhook';
import { newId, nowIso } from '../lib/ids';

/**
 * Traitement d'une notification SasPay validée par signature.
 * Règle : une commande ne passe à PAYÉ qu'après une revérification réussie auprès de SasPay
 * (montant et devise comparés à la commande). Sans clé API ni adresse d'API configurées,
 * la notification est journalisée en « verification_pending » et rien n'est crédité.
 */

export interface NotificationData {
  id?: string;
  reference?: string;
  status?: string;
  amount?: string;
  charged?: string;
  net_amount?: string;
  fee?: string;
  currency?: string;
  country?: string;
  network?: string;
}

export type ProcessOutcome =
  | { kind: 'rejected'; reason: string }
  | { kind: 'ignored' }
  | { kind: 'duplicate' }
  | { kind: 'verification_pending' }
  | { kind: 'verified'; orderId: string };

/** Les trois réglages sont nécessaires pour recevoir ET revérifier un paiement. */
export const isProviderReady = (env: Env): boolean =>
  Boolean(env.SASPAY_WEBHOOK_SECRET && env.SASPAY_API_KEY && env.SASPAY_API_BASE);

/** Convertit un montant décimal SasPay (« 25000.00 ») en unités mineures entières. */
export function toMinor(amount: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) return null;
  const [int, dec = ''] = amount.split('.');
  return Number(int) * 100 + Number((dec + '00').slice(0, 2));
}

export async function handleSasPayNotification(
  env: Env,
  rawBody: string,
  headers: { signature: string | null; timestamp: string | null },
  nowSeconds: number,
): Promise<ProcessOutcome> {
  if (!env.SASPAY_WEBHOOK_SECRET) return { kind: 'rejected', reason: 'not_configured' };

  const check = verifySasPaySignature({
    rawBody,
    signature: headers.signature,
    timestamp: headers.timestamp,
    secret: env.SASPAY_WEBHOOK_SECRET,
    nowSeconds,
  });
  if (!check.ok) return { kind: 'rejected', reason: check.reason };

  let parsed: { event?: string; data?: NotificationData };
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { kind: 'rejected', reason: 'invalid_json' };
  }
  const event = parsed.event ?? '';
  const data = parsed.data ?? {};
  const txn = data.id ?? null;

  if (!isHandledEvent(event) || !txn) {
    await logEvent(env, `${event}:${txn ?? '-'}`, event, txn, 'ignored');
    return { kind: 'ignored' };
  }

  const dedupeKey = `${event}:${txn}`;
  const inserted = await logEvent(env, dedupeKey, event, txn, 'received');
  if (!inserted) {
    // Une notification déjà reçue mais restée sans vérification (panne, réglage manquant) doit pouvoir être rejouée.
    // Le double crédit reste impossible : payments.provider_txn_id est unique.
    const previous = await env.DB.prepare('SELECT outcome FROM webhook_events WHERE dedupe_key = ?1')
      .bind(dedupeKey)
      .first<{ outcome: string }>();
    if (previous?.outcome !== 'received' && previous?.outcome !== 'verification_pending') return { kind: 'duplicate' };
  }

  // Revérification obligatoire auprès de SasPay (jamais de confiance dans la seule notification).
  const verified = await fetchVerifiedStatus(env, txn);
  if (!verified) {
    await setOutcome(env, dedupeKey, 'verification_pending');
    return { kind: 'verification_pending' };
  }
  // Échec ou annulation confirmés par SasPay : la commande en attente change de statut (jamais une commande payée).
  const closed = event === 'transaction.failed' ? 'FAILED' : event === 'transaction.cancelled' ? 'CANCELLED' : null;
  if (closed && verified.status === closed && data.reference) {
    await env.DB.prepare("UPDATE orders SET status = ?2, updated_at = ?3 WHERE provider_ref = ?1 AND status = 'PENDING'")
      .bind(data.reference, closed, nowIso())
      .run();
    await setOutcome(env, dedupeKey, 'verified');
    return { kind: 'ignored' };
  }
  if (verified.status !== 'SUCCESS' || event !== 'transaction.success') {
    await setOutcome(env, dedupeKey, 'ignored');
    return { kind: 'ignored' };
  }

  const order = data.reference
    ? await env.DB.prepare('SELECT id, amount_minor, currency FROM orders WHERE provider_ref = ?1')
        .bind(data.reference)
        .first<{ id: string; amount_minor: number; currency: string }>()
    : null;
  if (!order) {
    await setOutcome(env, dedupeKey, 'rejected');
    return { kind: 'rejected', reason: 'unknown_order' };
  }
  // Montant et devise doivent correspondre exactement à la commande.
  const paidMinor = verified.amount !== null ? toMinor(verified.amount) : null;
  if (paidMinor !== order.amount_minor || verified.currency !== order.currency) {
    await setOutcome(env, dedupeKey, 'rejected');
    return { kind: 'rejected', reason: 'amount_mismatch' };
  }
  // Commande déjà payée par une AUTRE transaction : l'argent a bien été reçu deux fois, on l'enregistre
  // pour qu'il apparaisse dans les finances et puisse être remboursé.

  const now = nowIso();
  const receipt = `REC-${now.slice(0, 10).replace(/-/g, '')}-${newId().slice(0, 8).toUpperCase()}`;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO payments (id, order_id, provider_txn_id, status, charged_minor, net_minor, fee_minor, currency, country, network, receipt_number, verified_at, created_at, updated_at)
       VALUES (?1, ?2, ?3, 'SUCCESS', ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11, ?11)`,
    ).bind(
      newId(),
      order.id,
      txn,
      toMinor(data.charged ?? '0') ?? 0,
      toMinor(data.net_amount ?? '0') ?? 0,
      toMinor(data.fee ?? '0') ?? 0,
      order.currency,
      data.country ?? null,
      data.network ?? null,
      receipt,
      now,
    ),
    env.DB.prepare(`UPDATE orders SET status = 'PAID', updated_at = ?2 WHERE id = ?1 AND status != 'PAID'`).bind(order.id, now),
    env.DB.prepare(`UPDATE webhook_events SET outcome = 'verified' WHERE dedupe_key = ?1`).bind(dedupeKey),
  ]);
  return { kind: 'verified', orderId: order.id };
}

interface VerifiedStatus {
  status: string;
  amount: string | null;
  currency: string | null;
}

/**
 * Appel de revérification. Renvoie null si la configuration est absente ou si la réponse est inexploitable.
 * L'adresse de l'API et la clé sont des secrets de configuration, jamais écrits dans le code.
 */
async function fetchVerifiedStatus(env: Env, txn: string): Promise<VerifiedStatus | null> {
  if (!env.SASPAY_API_BASE || !env.SASPAY_API_KEY) return null;
  try {
    const res = await fetch(`${env.SASPAY_API_BASE.replace(/\/$/, '')}/payments/${encodeURIComponent(txn)}/verify/`, {
      headers: { Authorization: `Bearer ${env.SASPAY_API_KEY}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: Record<string, unknown> } & Record<string, unknown>;
    const body = (json.data ?? json) as Record<string, unknown>;
    const status = typeof body.status === 'string' ? body.status : null;
    if (!status) return null;
    return {
      status,
      amount: typeof body.amount === 'string' ? body.amount : null,
      currency: typeof body.currency === 'string' ? body.currency : null,
    };
  } catch {
    return null;
  }
}

async function logEvent(
  env: Env,
  dedupeKey: string,
  eventType: string,
  txn: string | null,
  outcome: 'received' | 'ignored',
): Promise<boolean> {
  const res = await env.DB.prepare(
    'INSERT OR IGNORE INTO webhook_events (id, dedupe_key, event_type, provider_txn_id, outcome, received_at) VALUES (?1,?2,?3,?4,?5,?6)',
  )
    .bind(newId(), dedupeKey, eventType, txn, outcome, nowIso())
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

async function setOutcome(env: Env, dedupeKey: string, outcome: string): Promise<void> {
  await env.DB.prepare('UPDATE webhook_events SET outcome = ?2 WHERE dedupe_key = ?1').bind(dedupeKey, outcome).run();
}
