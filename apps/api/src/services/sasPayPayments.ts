import type { Env } from '../env';
import { newId, nowIso } from '../lib/ids';
import { enqueueStatement } from '../repositories/outbox';
import { getSessionStatus, isProviderReady, verifyPayment } from './sasPayClient';
import { isHandledEvent, verifySasPaySignature } from './sasPayWebhook';

/**
 * Rapprochement des paiements SasPay.
 * Règle : une commande ne passe à PAYÉ qu'après deux lectures chez SasPay — l'état de SA page de paiement, puis la
 * transaction elle-même (montant et devise comparés à la commande). La notification et le navigateur ne font que
 * déclencher cette vérification : la notification ne contient d'ailleurs aucune référence à notre commande.
 */

export interface PendingOrder {
  id: string;
  member_id: string | null;
  amount_minor: number;
  currency: string;
  provider_ref: string | null;
  checkout_url: string | null;
  created_at: string;
}

const ORDER_COLUMNS = 'id, member_id, amount_minor, currency, provider_ref, checkout_url, created_at';

/** review = argent signalé par SasPay mais ne correspondant pas à la commande : à vérifier à la main. */
export type SyncResult = 'paid' | 'pending' | 'closed' | 'review' | 'unavailable';

export async function syncOrder(env: Env, order: PendingOrder): Promise<SyncResult> {
  if (!order.provider_ref) {
    // La création de la page de paiement a été interrompue : aucun paiement n'est possible sur cette commande.
    if (Date.now() - Date.parse(order.created_at) < 60_000) return 'pending';
    await closeOrder(env, order.id, 'FAILED');
    return 'closed';
  }
  const session = await getSessionStatus(env, order.provider_ref);
  if (!session) return 'unavailable';

  if (session.transactionId && (session.status === 'PAID' || session.transactionStatus === 'SUCCESS')) {
    const p = await verifyPayment(env, session.transactionId);
    if (!p) return 'unavailable';
    if (p.status !== 'SUCCESS') return 'pending';
    if (p.requestedMinor !== order.amount_minor || p.currency !== order.currency) {
      await logEvent(env, `review:${session.transactionId}`, 'transaction.review', session.transactionId, 'rejected');
      return 'review';
    }
    await credit(env, order, session.transactionId, {
      charged: p.chargedMinor ?? order.amount_minor,
      net: p.netMinor ?? order.amount_minor,
      fee: p.feeMinor ?? 0,
    });
    return 'paid';
  }
  if (session.status === 'EXPIRED' || session.status === 'CANCELLED') {
    await closeOrder(env, order.id, session.transactionStatus === 'FAILED' ? 'FAILED' : 'CANCELLED');
    return 'closed';
  }
  return 'pending';
}

async function closeOrder(env: Env, id: string, status: 'FAILED' | 'CANCELLED'): Promise<void> {
  await env.DB.prepare("UPDATE orders SET status = ?2, updated_at = ?3 WHERE id = ?1 AND status = 'PENDING'").bind(id, status, nowIso()).run();
}

/** Sans effet si la transaction est déjà enregistrée : page, notification et tâche périodique peuvent se croiser. */
async function credit(env: Env, order: PendingOrder, txn: string, m: { charged: number; net: number; fee: number }): Promise<void> {
  const now = nowIso();
  const receipt = `REC-${now.slice(0, 10).replace(/-/g, '')}-${newId().slice(0, 8).toUpperCase()}`;
  const member = order.member_id
    ? await env.DB.prepare('SELECT email, locale FROM members WHERE id = ?1 AND deleted_at IS NULL').bind(order.member_id).first<{ email: string; locale: 'fr' | 'en' }>()
    : null;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO payments (id, order_id, provider_txn_id, status, charged_minor, net_minor, fee_minor, currency, receipt_number, verified_at, created_at, updated_at)
       VALUES (?1, ?2, ?3, 'SUCCESS', ?4, ?5, ?6, ?7, ?8, ?9, ?9, ?9) ON CONFLICT(provider_txn_id) DO NOTHING`,
    ).bind(newId(), order.id, txn, m.charged, m.net, m.fee, order.currency, receipt, now),
    env.DB.prepare("UPDATE orders SET status = 'PAID', updated_at = ?2 WHERE id = ?1").bind(order.id, now),
    ...(member && order.member_id
      ? [enqueueStatement(env.DB, { id: `receipt-${txn}`, type: 'payment_receipt', to: member.email, memberId: order.member_id, refId: txn, locale: member.locale }).stmt]
      : []),
  ]);
}

export async function pendingOrdersOf(db: D1Database, memberId: string): Promise<PendingOrder[]> {
  const { results } = await db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE member_id = ?1 AND status = 'PENDING' ORDER BY created_at`).bind(memberId).all<PendingOrder>();
  return results;
}

/** Vérifie les commandes en attente, les plus récentes d'abord, par petits groupes. */
export async function syncPendingOrders(env: Env, limit = 25): Promise<{ unavailable: number }> {
  if (!isProviderReady(env)) return { unavailable: 0 };
  const { results } = await env.DB.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE status = 'PENDING' ORDER BY created_at DESC LIMIT ?1`).bind(limit).all<PendingOrder>();
  let unavailable = 0;
  for (let i = 0; i < results.length; i += 5) {
    const states = await Promise.all(results.slice(i, i + 5).map((o) => syncOrder(env, o)));
    unavailable += states.filter((s) => s === 'unavailable').length;
  }
  return { unavailable };
}

// ---------- Notifications ----------

interface NotificationData {
  id?: string;
  country?: string;
  network?: string;
}

export type ProcessOutcome =
  | { kind: 'rejected'; reason: string }
  | { kind: 'ignored' }
  | { kind: 'duplicate' }
  | { kind: 'verification_pending' }
  | { kind: 'verified' };

export async function handleSasPayNotification(
  env: Env,
  rawBody: string,
  headers: { signature: string | null; timestamp: string | null },
  nowSeconds: number,
): Promise<ProcessOutcome> {
  if (!env.SASPAY_WEBHOOK_SECRET) return { kind: 'rejected', reason: 'not_configured' };
  const check = verifySasPaySignature({ rawBody, signature: headers.signature, timestamp: headers.timestamp, secret: env.SASPAY_WEBHOOK_SECRET, nowSeconds });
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
  const dedupeKey = `${event}:${txn ?? '-'}`;

  // Un échec n'est pas définitif : le membre peut réessayer sur la même page SasPay, jusqu'à son expiration.
  if (!isHandledEvent(event) || event !== 'transaction.success' || !txn) {
    await logEvent(env, dedupeKey, event, txn, 'ignored');
    return { kind: 'ignored' };
  }
  if (!(await logEvent(env, dedupeKey, event, txn, 'received'))) {
    // Une notification restée sans vérification (panne, réglage manquant) doit pouvoir être rejouée.
    const previous = await env.DB.prepare('SELECT outcome FROM webhook_events WHERE dedupe_key = ?1').bind(dedupeKey).first<{ outcome: string }>();
    if (previous?.outcome !== 'received' && previous?.outcome !== 'verification_pending') return { kind: 'duplicate' };
  }

  const verified = await verifyPayment(env, txn);
  if (!verified) return finish(env, dedupeKey, 'verification_pending');
  if (verified.status !== 'SUCCESS') return finish(env, dedupeKey, 'ignored');

  let unavailable = 0;
  if (!(await isRecorded(env, txn))) ({ unavailable } = await syncPendingOrders(env));
  if (!(await isRecorded(env, txn))) {
    if (unavailable > 0) return finish(env, dedupeKey, 'verification_pending');
    await setOutcome(env, dedupeKey, 'rejected');
    return { kind: 'rejected', reason: 'unmatched' };
  }
  await env.DB.prepare('UPDATE payments SET country = ?2, network = ?3 WHERE provider_txn_id = ?1')
    .bind(txn, data.country && data.country.length === 2 ? data.country : null, data.network ?? null)
    .run();
  return finish(env, dedupeKey, 'verified');
}

async function finish(env: Env, dedupeKey: string, kind: 'verification_pending' | 'ignored' | 'verified'): Promise<ProcessOutcome> {
  await setOutcome(env, dedupeKey, kind);
  return { kind };
}

const isRecorded = async (env: Env, txn: string): Promise<boolean> =>
  (await env.DB.prepare('SELECT 1 AS x FROM payments WHERE provider_txn_id = ?1').bind(txn).first()) !== null;

async function logEvent(env: Env, dedupeKey: string, eventType: string, txn: string | null, outcome: 'received' | 'ignored' | 'rejected'): Promise<boolean> {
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
