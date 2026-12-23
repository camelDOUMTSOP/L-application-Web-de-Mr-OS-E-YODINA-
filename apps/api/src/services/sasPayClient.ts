import type { Env } from '../env';

/** Appels à l'API SasPay (https://docs.saspay.me). Toute panne ou réponse inexploitable renvoie null. */

/** Les trois réglages sont nécessaires pour recevoir ET revérifier un paiement. */
export const isProviderReady = (env: Env): boolean =>
  Boolean(env.SASPAY_WEBHOOK_SECRET && env.SASPAY_API_KEY && env.SASPAY_API_BASE);

async function request(env: Env, path: string, body?: unknown): Promise<Record<string, unknown> | null> {
  if (!env.SASPAY_API_BASE || !env.SASPAY_API_KEY) return null;
  try {
    const res = await fetch(`${env.SASPAY_API_BASE.replace(/\/$/, '')}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${env.SASPAY_API_KEY}`,
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown> | null;
    const data = json?.data ?? json; // toutes les réponses sont dans l'enveloppe { success, data, code }
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

export interface CheckoutInput {
  orderId: string;
  amountMinor: number;
  currency: string;
  description: string;
  customerName: string;
  customerEmail: string;
  returnUrl: string;
  expiresAt: string;
}

export async function createCheckoutSession(env: Env, i: CheckoutInput): Promise<{ id: string; url: string } | null> {
  const r = await request(env, '/checkout-sessions/', {
    amount: (i.amountMinor / 100).toFixed(2),
    currency: i.currency,
    description: i.description,
    customer_name: i.customerName,
    customer_email: i.customerEmail,
    return_url: i.returnUrl,
    expires_at: i.expiresAt,
    fee_charge_mode: 'ADD_ON', // les frais s'ajoutent au montant payé par le membre
    metadata: { order_id: i.orderId },
  });
  const id = str(r?.id);
  const url = str(r?.checkout_url);
  return id && url && isSasPayUrl(url) ? { id, url } : null;
}

/** Le membre n'est jamais redirigé ailleurs que chez SasPay. */
function isSasPayUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname === 'saspay.me' || u.hostname.endsWith('.saspay.me'));
  } catch {
    return false;
  }
}

export interface SessionStatus {
  status: string;
  transactionId: string | null;
  transactionStatus: string | null;
}

export async function getSessionStatus(env: Env, sessionId: string): Promise<SessionStatus | null> {
  const r = await request(env, `/checkout-sessions/${encodeURIComponent(sessionId)}/status/`);
  const status = str(r?.status);
  return status ? { status, transactionId: str(r?.transaction_id), transactionStatus: str(r?.transaction_status) } : null;
}

export interface VerifiedPayment {
  status: string;
  requestedMinor: number | null;
  chargedMinor: number | null;
  netMinor: number | null;
  feeMinor: number | null;
  currency: string | null;
}

/** Convertit un montant décimal SasPay (« 25000.00 ») en unités mineures entières. */
export function toMinor(amount: unknown): number | null {
  if (typeof amount !== 'string' || !/^\d+(\.\d{1,2})?$/.test(amount)) return null;
  const [int, dec = ''] = amount.split('.');
  return Number(int) * 100 + Number((dec + '00').slice(0, 2));
}

export async function verifyPayment(env: Env, transactionId: string): Promise<VerifiedPayment | null> {
  const r = await request(env, `/payments/${encodeURIComponent(transactionId)}/verify/`);
  const status = str(r?.status);
  if (!r || !status) return null;
  return {
    status,
    requestedMinor: toMinor(r.requested_amount),
    chargedMinor: toMinor(r.debited_amount),
    netMinor: toMinor(r.net_amount),
    feeMinor: toMinor(r.client_fee),
    currency: str(r.currency),
  };
}
