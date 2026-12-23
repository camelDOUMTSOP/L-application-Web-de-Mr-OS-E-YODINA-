import {
  PAID_OFFERS,
  PAYMENT_STATUSES,
  installmentState,
  secondInstallmentDates,
  type AdminOffer,
  type AdminTransaction,
  type Currency,
  type CurrencyTotals,
  type FinanceFilters,
  type PaidOffer,
  type Paginated,
  type PaymentStatus,
  type RepresentativePayments,
} from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';

/** Statut affiché : le remboursement prime, puis le paiement, puis la commande. */
const STATUS_SQL = `CASE WHEN r.id IS NOT NULL THEN 'REFUNDED' WHEN p.status = 'SUCCESS' THEN 'PAID' ELSE o.status END`;
const FROM_SQL = `FROM orders o
  LEFT JOIN payments p ON p.order_id = o.id
  LEFT JOIN refunds r ON r.payment_id = p.id
  LEFT JOIN members m ON m.id = o.member_id AND m.deleted_at IS NULL`;

interface OfferRow {
  code: PaidOffer;
  amount_minor: number | null;
  currency: Currency | null;
  enabled: number;
  updated_at: string;
}
const toOffer = (r: OfferRow): AdminOffer => ({
  code: r.code,
  amountMinor: r.amount_minor,
  currency: r.currency,
  enabled: r.enabled === 1,
  updatedAt: r.updated_at,
});

export async function getOffer(db: D1Database, code: PaidOffer): Promise<AdminOffer | null> {
  const r = await db.prepare('SELECT code, amount_minor, currency, enabled, updated_at FROM offers WHERE code = ?1').bind(code).first<OfferRow>();
  return r ? toOffer(r) : null;
}

export async function listOffers(db: D1Database): Promise<AdminOffer[]> {
  const offers = await Promise.all(PAID_OFFERS.map((c) => getOffer(db, c)));
  return offers.filter((o): o is AdminOffer => o !== null);
}

export async function updateOffer(
  db: D1Database,
  code: PaidOffer,
  v: { amountMinor: number | null; currency: Currency | null; enabled: boolean },
): Promise<void> {
  await db
    .prepare('UPDATE offers SET amount_minor = ?2, currency = ?3, enabled = ?4, updated_at = ?5 WHERE code = ?1')
    .bind(code, v.amountMinor, v.currency, v.enabled ? 1 : 0, nowIso())
    .run();
}

export async function financeTotals(db: D1Database): Promise<CurrencyTotals[]> {
  const { results } = await db
    .prepare(
      `SELECT p.currency AS currency, COUNT(*) AS payments, SUM(p.charged_minor) AS chargedMinor, SUM(p.fee_minor) AS feeMinor,
              SUM(p.net_minor) AS netMinor, COALESCE(SUM(r.amount_minor), 0) AS refundedMinor
       FROM payments p LEFT JOIN refunds r ON r.payment_id = p.id
       WHERE p.status = 'SUCCESS' GROUP BY p.currency ORDER BY p.currency`,
    )
    .all<CurrencyTotals>();
  return results;
}

export async function financeCounts(db: D1Database): Promise<Record<PaymentStatus, number>> {
  const counts = Object.fromEntries(PAYMENT_STATUSES.map((s) => [s, 0])) as Record<PaymentStatus, number>;
  const { results } = await db.prepare(`SELECT ${STATUS_SQL} AS status, COUNT(*) AS n ${FROM_SQL} GROUP BY 1`).all<{ status: PaymentStatus; n: number }>();
  for (const r of results) counts[r.status] = r.n;
  return counts;
}

/** Un versement remboursé ne compte plus. Les dossiers incomplets, du plus ancien au plus récent, passent en premier. */
export async function listRepresentativePayments(db: D1Database, now = new Date()): Promise<RepresentativePayments[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM (
         SELECT m.id AS memberId, m.full_name AS memberName,
                MIN(CASE WHEN o.installment = 1 THEN p.verified_at END) AS firstPaidAt,
                MIN(CASE WHEN o.installment = 2 THEN p.verified_at END) AS secondPaidAt
         FROM payments p JOIN orders o ON o.id = p.order_id
         JOIN members m ON m.id = o.member_id AND m.deleted_at IS NULL
         LEFT JOIN refunds r ON r.payment_id = p.id
         WHERE o.offer_code = 'representative' AND p.status = 'SUCCESS' AND r.id IS NULL
         GROUP BY m.id, m.full_name)
       WHERE firstPaidAt IS NOT NULL ORDER BY secondPaidAt IS NOT NULL, firstPaidAt LIMIT 200`,
    )
    .all<Pick<RepresentativePayments, 'memberId' | 'memberName' | 'firstPaidAt' | 'secondPaidAt'>>();
  return results.map((r) => ({ ...r, ...secondInstallmentDates(r.firstPaidAt), state: installmentState(r.firstPaidAt, r.secondPaidAt, now) }));
}

export async function countNotificationsToCheck(db: D1Database): Promise<number> {
  const r = await db
    .prepare("SELECT COUNT(*) AS n FROM webhook_events WHERE outcome IN ('received', 'verification_pending', 'rejected')")
    .first<{ n: number }>();
  return r?.n ?? 0;
}

function where(f: FinanceFilters): { sql: string; params: unknown[] } {
  const w: string[] = [];
  const params: unknown[] = [];
  if (f.status) {
    w.push(`${STATUS_SQL} = ?`);
    params.push(f.status);
  }
  if (f.from) {
    w.push('substr(o.created_at, 1, 10) >= ?');
    params.push(f.from);
  }
  if (f.to) {
    w.push('substr(o.created_at, 1, 10) <= ?');
    params.push(f.to);
  }
  return { sql: w.length ? `WHERE ${w.join(' AND ')}` : '', params };
}

const SELECT_SQL = `SELECT o.id AS orderId, p.id AS paymentId, m.id AS memberId, m.full_name AS memberName, o.offer_code AS offerCode, o.installment AS installment,
  ${STATUS_SQL} AS status, o.currency AS currency, o.amount_minor AS amountMinor, p.charged_minor AS chargedMinor,
  p.fee_minor AS feeMinor, p.net_minor AS netMinor, r.amount_minor AS refundedMinor, r.reason AS refundReason,
  p.country AS country, p.network AS network, p.provider_txn_id AS transactionRef, p.receipt_number AS receiptNumber,
  o.created_at AS createdAt, p.verified_at AS paidAt ${FROM_SQL}`;

export async function listTransactions(db: D1Database, f: FinanceFilters, limit: number, offset: number): Promise<AdminTransaction[]> {
  const { sql, params } = where(f);
  const { results } = await db
    .prepare(`${SELECT_SQL} ${sql} ORDER BY o.created_at DESC, o.id, p.created_at LIMIT ? OFFSET ?`)
    .bind(...params, limit, offset)
    .all<AdminTransaction>();
  return results;
}

export async function pageTransactions(db: D1Database, f: FinanceFilters, page: number, pageSize: number): Promise<Paginated<AdminTransaction>> {
  const { sql, params } = where(f);
  const total = (await db.prepare(`SELECT COUNT(*) AS n ${FROM_SQL} ${sql}`).bind(...params).first<{ n: number }>())?.n ?? 0;
  return { items: await listTransactions(db, f, pageSize, (page - 1) * pageSize), page, pageSize, total };
}

export async function getSuccessfulPayment(db: D1Database, id: string): Promise<{ id: string; charged_minor: number; currency: string } | null> {
  return db.prepare("SELECT id, charged_minor, currency FROM payments WHERE id = ?1 AND status = 'SUCCESS'").bind(id).first();
}

/** Renvoie false si ce paiement est déjà remboursé (unicité garantie par la base). */
export async function insertRefund(db: D1Database, paymentId: string, amountMinor: number, reason: string, adminId: string): Promise<boolean> {
  const res = await db
    .prepare('INSERT INTO refunds (id, payment_id, amount_minor, reason, admin_user_id, created_at) VALUES (?1,?2,?3,?4,?5,?6) ON CONFLICT(payment_id) DO NOTHING')
    .bind(newId(), paymentId, amountMinor, reason, adminId, nowIso())
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export interface Receipt {
  receiptNumber: string;
  installment: number;
  currency: string;
  amountMinor: number;
  feeMinor: number;
  chargedMinor: number;
  paidAt: string;
}
export async function getReceipt(db: D1Database, transactionId: string): Promise<Receipt | null> {
  return db
    .prepare(
      `SELECT p.receipt_number AS receiptNumber, o.installment AS installment, p.currency AS currency, o.amount_minor AS amountMinor,
              p.fee_minor AS feeMinor, p.charged_minor AS chargedMinor, p.verified_at AS paidAt
       FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.provider_txn_id = ?1`,
    )
    .bind(transactionId)
    .first<Receipt>();
}
