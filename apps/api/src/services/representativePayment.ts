import {
  REPRESENTATIVE_TERMS,
  installmentAmounts,
  installmentState,
  secondInstallmentDates,
  type InstallmentStatus,
  type Locale,
  type PaymentPageState,
} from '@yodina/shared';
import type { Env } from '../env';
import { hmac, hmacVerify } from '../lib/crypto';
import { HttpError } from '../lib/errors';
import { newId, nowIso } from '../lib/ids';
import { getOffer } from '../repositories/finance';
import { createCheckoutSession, isProviderReady } from './sasPayClient';
import { pendingOrdersOf, syncOrder } from './sasPayPayments';

const PURPOSE = 'representative-payment';
const SESSION_HOURS = 24;

interface Candidate {
  id: string;
  member_code: string;
  full_name: string;
  email: string;
  representation_status: string;
}

/** Lien personnel. Le jeton est placé après « # » : il n'apparaît ni dans les journaux ni dans l'en-tête Referer. */
export async function paymentLink(env: Env, memberId: string, locale: Locale): Promise<string> {
  const token = `${memberId}.${await hmac(env.APP_SECRET, PURPOSE, memberId)}`;
  return `${env.PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/representative/payment#t=${encodeURIComponent(token)}`;
}

/** Le jeton ne suffit pas : le candidat doit toujours être accepté par YODINA. */
async function candidateFrom(env: Env, token: string): Promise<Candidate> {
  const i = token.lastIndexOf('.');
  const id = token.slice(0, Math.max(i, 0));
  const member =
    id && (await hmacVerify(env.APP_SECRET, PURPOSE, id, token.slice(i + 1)))
      ? await env.DB.prepare('SELECT id, member_code, full_name, email, representation_status FROM members WHERE id = ?1 AND deleted_at IS NULL').bind(id).first<Candidate>()
      : null;
  if (!member) throw new HttpError(400, 'invalid_token', 'Invalid token');
  if (member.representation_status !== 'approved') throw new HttpError(403, 'not_approved', 'Not approved');
  return member;
}

export async function isPaymentOpen(env: Env): Promise<boolean> {
  return isProviderReady(env) && (await getOffer(env.DB, 'representative'))?.enabled === true;
}

interface PaidRow {
  installment: 1 | 2;
  amount_minor: number;
  total_minor: number | null;
  currency: string;
  verified_at: string;
  receipt_number: string | null;
}

async function stateOf(env: Env, member: Candidate): Promise<PaymentPageState> {
  // Le retour du membre déclenche la vérification, sans attendre la notification.
  const pending = isProviderReady(env) ? await pendingOrdersOf(env.DB, member.id) : [];
  const review = (await Promise.all(pending.map((o) => syncOrder(env, o)))).includes('review');

  const { results } = await env.DB.prepare(
    `SELECT o.installment, o.amount_minor, o.total_minor, o.currency, p.verified_at, p.receipt_number
     FROM orders o JOIN payments p ON p.order_id = o.id AND p.status = 'SUCCESS'
     LEFT JOIN refunds r ON r.payment_id = p.id
     WHERE o.member_id = ?1 AND o.offer_code = 'representative' AND r.id IS NULL ORDER BY p.verified_at DESC`,
  )
    .bind(member.id)
    .all<PaidRow>();
  const first = results.find((r) => r.installment === 1);
  const second = results.find((r) => r.installment === 2);
  const offer = await getOffer(env.DB, 'representative');

  const totalMinor = first?.total_minor ?? offer?.amountMinor ?? REPRESENTATIVE_TERMS.defaultAmountMinor;
  const [a, b] = installmentAmounts(totalMinor);
  const firstAmount = first?.amount_minor ?? a;
  const unpaid: InstallmentStatus = review ? 'review' : 'due';
  const secondStatus: InstallmentStatus = second
    ? 'paid'
    : !first
      ? 'later'
      : installmentState(first.verified_at, null, new Date()) === 'overdue' && !review
        ? 'expired'
        : unpaid;
  return {
    memberCode: member.member_code,
    open: offer?.enabled === true && isProviderReady(env),
    currency: first?.currency ?? offer?.currency ?? REPRESENTATIVE_TERMS.defaultCurrency,
    totalMinor,
    installments: [
      { number: 1, amountMinor: firstAmount, status: first ? 'paid' : unpaid, paidAt: first?.verified_at ?? null, receiptNumber: first?.receipt_number ?? null, dueAt: null },
      {
        number: 2,
        amountMinor: second?.amount_minor ?? (first ? totalMinor - firstAmount : b),
        status: secondStatus,
        paidAt: second?.verified_at ?? null,
        receiptNumber: second?.receipt_number ?? null,
        dueAt: first ? secondInstallmentDates(first.verified_at).dueAt : null,
      },
    ],
  };
}

export const paymentPageState = async (env: Env, token: string): Promise<PaymentPageState> => stateOf(env, await candidateFrom(env, token));

const DESCRIPTIONS: Record<Locale, (n: number) => string> = {
  fr: (n) => `YODINA — Mandat de représentant officiel, tranche ${n}/2`,
  en: (n) => `YODINA — Official representative mandate, instalment ${n}/2`,
};

/** Crée (ou reprend) la page de paiement SasPay de la prochaine tranche. Le montant vient toujours du serveur. */
export async function startCheckout(env: Env, token: string, locale: Locale): Promise<{ url: string }> {
  const member = await candidateFrom(env, token);
  const state = await stateOf(env, member);
  if (!state.open) throw new HttpError(409, 'payment_closed', 'Payment closed');
  const due = state.installments.find((i) => i.status === 'due');
  if (!due) throw new HttpError(409, 'nothing_due', 'Nothing to pay');

  // Une page encore ouverte est reprise ; sinon on risquerait un double paiement.
  const [open] = await pendingOrdersOf(env.DB, member.id);
  if (open) {
    if (open.checkout_url) return { url: open.checkout_url };
    throw new HttpError(409, 'in_progress', 'Payment being prepared');
  }

  const id = newId();
  const now = nowIso();
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO orders (id, member_id, offer_code, installment, amount_minor, total_minor, currency, status, terms_accepted_at, created_at, updated_at)
     VALUES (?1, ?2, 'representative', ?3, ?4, ?5, ?6, 'PENDING', ?7, ?7, ?7)`,
  )
    .bind(id, member.id, due.number, due.amountMinor, state.totalMinor, state.currency, now)
    .run();
  if ((inserted.meta?.changes ?? 0) === 0) throw new HttpError(409, 'in_progress', 'Payment being prepared');

  const session = await createCheckoutSession(env, {
    orderId: id,
    amountMinor: due.amountMinor,
    currency: state.currency,
    description: DESCRIPTIONS[locale](due.number),
    customerName: member.full_name,
    customerEmail: member.email,
    returnUrl: `${env.PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/representative/payment?done=1`,
    expiresAt: new Date(Date.now() + SESSION_HOURS * 3_600_000).toISOString(),
  });
  if (!session) {
    await env.DB.prepare("UPDATE orders SET status = 'FAILED', updated_at = ?2 WHERE id = ?1").bind(id, nowIso()).run();
    throw new HttpError(502, 'provider_unavailable', 'Payment provider unavailable');
  }
  await env.DB.prepare('UPDATE orders SET provider_ref = ?2, checkout_url = ?3, updated_at = ?4 WHERE id = ?1').bind(id, session.id, session.url, nowIso()).run();
  return { url: session.url };
}
