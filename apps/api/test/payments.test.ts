import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseEnv, call, createDb } from './helpers';
import { app } from '../src/index';
import { syncPendingOrders } from '../src/services/sasPayPayments';
import { paymentLink } from '../src/services/representativePayment';
import { secondInstallmentDates } from '@yodina/shared';
import type { Env } from '../src/env';

// Toutes les notifications ici sont FABRIQUÉES. Aucun appel réel à SasPay : l'API est simulée.
const SECRET = 'whsec_fixture_only';
const API_BASE = 'https://sasapay.fixture.test/api/v1';
const REF = 'session-fixture-1';
const TXN = 'txn-fixture-1';

let mf: { dispose: () => Promise<void> };
let db: D1Database;
let env: Env;
let verifyResponse: Record<string, unknown> | null;
/** Pages de paiement connues du faux SasPay (formes de réponse : docs.saspay.me). */
let sessions: Record<string, { status: string; transaction_id: string | null; transaction_status: string | null }>;
let created: Record<string, unknown>[];
const PAID = { status: 'SUCCESS', requested_amount: '25000.00', client_fee: '625.00', debited_amount: '25625.00', net_amount: '25000.00', currency: 'XOF' };

beforeAll(async () => {
  ({ mf, db } = await createDb());
});
afterAll(async () => {
  await mf.dispose();
});

beforeEach(async () => {
  verifyResponse = PAID;
  sessions = { [REF]: { status: 'PAID', transaction_id: TXN, transaction_status: 'SUCCESS' } };
  created = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const ok = (data: unknown, status = 200) => new Response(JSON.stringify({ success: true, data, code: status }), { status });
      const path = String(url).replace(API_BASE, '');
      if (path === '/checkout-sessions/' && init?.method === 'POST') {
        created.push(JSON.parse(String(init.body)) as Record<string, unknown>);
        const id = `session-new-${created.length}`;
        sessions[id] = { status: 'PENDING', transaction_id: null, transaction_status: null };
        return ok({ id, checkout_url: `https://pay.saspay.me/checkout/${id}`, status: 'PENDING' }, 201);
      }
      const session = /^\/checkout-sessions\/([\w-]+)\/status\/$/.exec(path)?.[1];
      if (session && sessions[session]) return ok({ id: session, ...sessions[session] });
      if (/^\/payments\/txn-[\w-]+\/verify\/$/.test(path)) return verifyResponse ? ok(verifyResponse) : new Response('{}', { status: 500 });
      return new Response('{}', { status: 404 });
    }),
  );
  await db.batch([
    db.prepare('DELETE FROM webhook_events'),
    db.prepare('DELETE FROM email_outbox'),
    db.prepare('DELETE FROM refunds'),
    db.prepare('DELETE FROM payments'),
    db.prepare('DELETE FROM orders'),
    db.prepare("UPDATE offers SET enabled = 0, amount_minor = NULL, currency = NULL"),
  ]);
  await db
    .prepare(
      `INSERT INTO orders (id, member_id, offer_code, amount_minor, currency, status, provider_ref, created_at, updated_at)
       VALUES ('order-fixture-1', NULL, 'membership', 2500000, 'XOF', 'PENDING', ?1, '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z')`,
    )
    .bind(REF)
    .run();
  env = baseEnv(db, { SASPAY_WEBHOOK_SECRET: SECRET, SASPAY_API_BASE: API_BASE, SASPAY_API_KEY: 'sk_fixture_only' });
});

function notification(over: Partial<{ event: string; id: string }> = {}) {
  return JSON.stringify({
    event: over.event ?? 'transaction.success',
    data: {
      id: over.id ?? TXN,
      reference: 'TXN-2026-000456', // propre à SasPay : sans lien avec nos commandes
      status: 'SUCCESS',
      amount: '25000.00',
      fee: '625.00',
      charged: '25625.00',
      net_amount: '25000.00',
      currency: 'XOF',
      country: 'CM',
      network: 'mtn_cm',
    },
  });
}

function signedHeaders(body: string, opts: { secret?: string; ts?: number } = {}) {
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000));
  const sig = createHmac('sha256', opts.secret ?? SECRET).update(`${ts}.${body}`).digest('hex');
  return { 'X-Webhook-Signature': sig, 'X-Webhook-Timestamp': ts, 'X-Webhook-Event': 'transaction.success' };
}

async function post(body: string, headers: Record<string, string>, e: Env = env): Promise<Response> {
  const c = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
  return app.fetch(
    new Request('https://api.test/api/webhooks/saspay', { method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers } }),
    e,
    c,
  );
}

const orderStatus = async () =>
  (await db.prepare("SELECT status FROM orders WHERE id = 'order-fixture-1'").first<{ status: string }>())!.status;
const paymentCount = async () =>
  (await db.prepare('SELECT COUNT(*) AS n FROM payments').first<{ n: number }>())!.n;

describe('notifications SasPay : route /api/webhooks/saspay', () => {
  it('refuse une signature invalide (403) et ne touche pas la commande', async () => {
    const body = notification();
    const res = await post(body, signedHeaders(body, { secret: 'autre' }));
    expect(res.status).toBe(403);
    expect(await orderStatus()).toBe('PENDING');
  });

  it('refuse une notification rejouée hors fenêtre de 5 minutes', async () => {
    const body = notification();
    const res = await post(body, signedHeaders(body, { ts: Math.floor(Date.now() / 1000) - 3600 }));
    expect(res.status).toBe(403);
  });

  it('ne crédite rien sans configuration de revérification (503, à rejouer)', async () => {
    const body = notification();
    const res = await post(body, signedHeaders(body), baseEnv(db, { SASPAY_WEBHOOK_SECRET: SECRET }));
    expect(res.status).toBe(503);
    expect(await orderStatus()).toBe('PENDING');
    expect(await paymentCount()).toBe(0);
  });

  it('valide une commande après revérification : paiement, reçu, statut PAYÉ', async () => {
    const body = notification();
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(200);
    expect(await orderStatus()).toBe('PAID');
    const p = await db.prepare('SELECT status, charged_minor, net_minor, fee_minor, receipt_number FROM payments').first<{
      status: string;
      charged_minor: number;
      net_minor: number;
      fee_minor: number;
      receipt_number: string;
    }>();
    expect(p).toMatchObject({ status: 'SUCCESS', charged_minor: 2562500, net_minor: 2500000, fee_minor: 62500 });
    expect(p!.receipt_number).toMatch(/^REC-\d{8}-[A-Z0-9]{8}$/);
  });

  it('ne crédite jamais deux fois la même notification', async () => {
    const body = notification();
    await post(body, signedHeaders(body));
    const again = await post(body, signedHeaders(body));
    expect(again.status).toBe(200);
    expect(await paymentCount()).toBe(1);
  });

  it('refuse si le montant revérifié ne correspond pas à la commande', async () => {
    verifyResponse = { ...PAID, requested_amount: '1.00' };
    const body = notification();
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(403);
    expect(await orderStatus()).toBe('PENDING');
    expect(await paymentCount()).toBe(0);
  });

  it('refuse si la devise revérifiée diffère de la commande', async () => {
    verifyResponse = { ...PAID, currency: 'USD' };
    const body = notification();
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(403);
    expect(await orderStatus()).toBe('PENDING');
  });

  it('ne crédite pas si la revérification indique un échec', async () => {
    verifyResponse = { ...PAID, status: 'FAILED' };
    const body = notification();
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(200);
    expect(await orderStatus()).toBe('PENDING');
  });

  it('ignore les événements qui ne concernent pas les paiements', async () => {
    const body = notification({ event: 'settlement.success' });
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(200);
    expect(await paymentCount()).toBe(0);
    expect(await orderStatus()).toBe('PENDING');
  });

  it('reprend une notification restée sans vérification quand SasPay la renvoie', async () => {
    const body = notification();
    verifyResponse = null; // SasPay momentanément injoignable
    expect((await post(body, signedHeaders(body))).status).toBe(503);
    expect(await paymentCount()).toBe(0);
    verifyResponse = PAID;
    expect((await post(body, signedHeaders(body))).status).toBe(200);
    expect(await orderStatus()).toBe('PAID');
    expect(await paymentCount()).toBe(1);
  });

  it('laisse le membre réessayer après un échec, puis ferme la commande quand la page expire', async () => {
    sessions[REF] = { status: 'PENDING', transaction_id: 'txn-ko', transaction_status: 'FAILED' };
    const failed = notification({ event: 'transaction.failed' });
    expect((await post(failed, signedHeaders(failed))).status).toBe(200);
    await syncPendingOrders(env);
    expect(await orderStatus()).toBe('PENDING');
    sessions[REF].status = 'EXPIRED';
    await syncPendingOrders(env);
    expect(await orderStatus()).toBe('FAILED');
  });

  it('retrouve un paiement dont la notification s’est perdue, sans doublon si elle arrive ensuite', async () => {
    await syncPendingOrders(env);
    expect(await orderStatus()).toBe('PAID');
    const body = notification();
    expect((await post(body, signedHeaders(body))).status).toBe(200);
    expect(await paymentCount()).toBe(1);
    const p = await db.prepare('SELECT country, network FROM payments').first();
    expect(p).toEqual({ country: 'CM', network: 'mtn_cm' });
  });

  it('n’attribue jamais à une commande une transaction étrangère', async () => {
    sessions[REF] = { status: 'PENDING', transaction_id: null, transaction_status: null };
    const body = notification({ id: 'txn-fixture-2' });
    expect((await post(body, signedHeaders(body))).status).toBe(403);
    expect(await orderStatus()).toBe('PENDING');
    expect(await paymentCount()).toBe(0);
  });
});

const MEMBER = {
  id: '', member_code: '', full_name: 'Membre Fictif', email: '', email_normalized: '', country: 'CD', city: 'Beni', whatsapp_e164: '+243000000000',
  profession: 'student', main_objective: 'network', experience_level: 'beginner', weekly_availability: 'lt2', twelve_month_goal: 'x',
  engagement_level: 'discover', representation_interest: 'yes_city', terms_accepted_at: 'x', privacy_accepted_at: 'x', age_confirmed_at: 'x',
  legal_version: 'x', created_at: 'x', updated_at: 'x',
};
const memberCols = Object.keys(MEMBER).join(',');
const memberValues = (x: string) =>
  Object.values({ ...MEMBER, id: `rep-${x}`, member_code: `YOD-REP${x}`, email: `rep-${x}@example.test`, email_normalized: `rep-${x}@example.test` });

describe('finances (administration)', () => {
  const H = { 'X-Requested-With': 'yodina-admin' };
  const asRole = async (role: string, over: Partial<Env> = {}) => {
    const email = `fin-${role}@example.test`;
    await db
      .prepare("INSERT INTO admin_users (id, email, role, is_active, created_at, updated_at) VALUES (?1,?2,?3,1,'x','x') ON CONFLICT(email) DO NOTHING")
      .bind(`fin_${role}`, email, role)
      .run();
    return { ...env, DEV_ADMIN_EMAIL: email, ...over };
  };
  const pay = async () => {
    const body = notification();
    await post(body, signedHeaders(body));
    return (await db.prepare('SELECT id FROM payments').first<{ id: string }>())!.id;
  };

  it('réserve la consultation aux gestionnaires, le prix et les remboursements au propriétaire', async () => {
    const id = await pay();
    const viewer = await asRole('viewer');
    for (const p of ['/finance', '/finance/transactions', '/finance/export.csv']) {
      expect((await call(viewer, `/api/admin${p}`)).status).toBe(403);
    }
    const manager = await asRole('manager');
    expect((await call(manager, '/api/admin/finance')).status).toBe(200);
    const offer = { amountMinor: 5000, currency: 'USD', enabled: false };
    expect((await call(manager, '/api/admin/finance/offers/representative', { method: 'PATCH', body: offer, headers: H })).status).toBe(403);
    expect((await call(manager, `/api/admin/finance/payments/${id}/refund`, { body: { amountMinor: 100, reason: 'Erreur' }, headers: H })).status).toBe(403);
  });

  it('refuse d’ouvrir le paiement sans prix ou sans SasPay configuré, et ne rend jamais l’adhésion payante', async () => {
    const owner = await asRole('owner');
    const patch = (e: Env, code: string, body: unknown) => call(e, `/api/admin/finance/offers/${code}`, { method: 'PATCH', body, headers: H });
    expect((await patch(owner, 'representative', { amountMinor: null, currency: null, enabled: true })).status).toBe(400);
    const priced = { amountMinor: 5000, currency: 'USD', enabled: true };
    expect((await patch(await asRole('owner', { SASPAY_API_KEY: undefined }), 'representative', priced)).status).toBe(409);
    expect((await patch(owner, 'membership', priced)).status).toBe(404);
    const ok = await patch(owner, 'representative', priced);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ amountMinor: 5000, currency: 'USD', enabled: true });
  });

  it('calcule les totaux, enregistre un remboursement unique et l’inscrit au journal', async () => {
    const id = await pay();
    const owner = await asRole('owner');
    const refund = (amountMinor: number) => call(owner, `/api/admin/finance/payments/${id}/refund`, { body: { amountMinor, reason: 'Demande du membre' }, headers: H });
    expect((await refund(9_999_999)).status).toBe(400); // plus que le montant débité
    expect((await refund(2_500_000)).status).toBe(201);
    expect((await refund(2_500_000)).status).toBe(409);

    const s = (await (await call(owner, '/api/admin/finance')).json()) as { totals: unknown[]; counts: Record<string, number> };
    expect(s.totals).toEqual([{ currency: 'XOF', payments: 1, chargedMinor: 2562500, feeMinor: 62500, netMinor: 2500000, refundedMinor: 2500000 }]);
    expect(s.counts).toMatchObject({ REFUNDED: 1, PAID: 0, PENDING: 0 });
    const n = await db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'payment.refund' AND entity_id = ?1").bind(id).first<{ n: number }>();
    expect(n!.n).toBe(1);
  });

  it('filtre les transactions et exporte le rapport sans le nom du payeur', async () => {
    await pay();
    const manager = await asRole('manager');
    const list = async (q: string) => ((await (await call(manager, `/api/admin/finance/transactions?${q}`)).json()) as { total: number }).total;
    expect(await list('status=PAID')).toBe(1);
    expect(await list('status=FAILED')).toBe(0);
    expect(await list('from=2026-12-01&to=2026-12-01')).toBe(1);
    expect(await list('from=2026-12-02')).toBe(0);
    const csv = await (await call(manager, '/api/admin/finance/export.csv')).text();
    expect(csv).toContain('25625.00,625.00,25000.00');
    expect(csv).not.toContain('member_name');
  });

  it('signale les notifications non rapprochées', async () => {
    const body = notification({ id: 'txn-inconnue' });
    await post(body, signedHeaders(body));
    const s = (await (await call(await asRole('manager'), '/api/admin/finance')).json()) as { notificationsToCheck: number };
    expect(s.notificationsToCheck).toBe(1);
  });

  it('suit les deux tranches et publie le prix sans jamais ouvrir le paiement sans SasPay', async () => {
    await db.batch([
      db.prepare("UPDATE offers SET amount_minor = 15000, currency = 'USD', enabled = 1 WHERE code = 'representative'"),
      ...['a', 'b', 'c', 'd'].map((x) =>
        db.prepare(`INSERT OR IGNORE INTO members (${memberCols}) VALUES (${memberCols.split(',').map(() => '?').join(',')})`).bind(...memberValues(x)),
      ),
      ...([['a', 1, 1], ['b', 1, 63], ['c', 1, 90], ['d', 1, 90], ['d', 2, 40]] as const).flatMap(([m, n, days]) => {
        const at = new Date(Date.now() - days * 86_400_000).toISOString();
        return [
          db.prepare("INSERT INTO orders (id, member_id, offer_code, installment, amount_minor, currency, status, created_at, updated_at) VALUES (?1,?2,'representative',?3,7500,'USD','PAID',?4,?4)").bind(`o-${m}${n}`, `rep-${m}`, n, at),
          db.prepare("INSERT INTO payments (id, order_id, provider_txn_id, status, charged_minor, net_minor, fee_minor, currency, verified_at, created_at, updated_at) VALUES (?1,?2,?1,'SUCCESS',7500,7500,0,'USD',?3,?3,?3)").bind(`p-${m}${n}`, `o-${m}${n}`, at),
        ];
      }),
    ]);
    const s = (await (await call(await asRole('manager'), '/api/admin/finance')).json()) as { representatives: { memberId: string; state: string }[] };
    const states = Object.fromEntries(s.representatives.map((r) => [r.memberId, r.state]));
    expect(states).toMatchObject({ 'rep-a': 'waiting', 'rep-c': 'overdue', 'rep-d': 'complete' });
    expect(['waiting', 'grace']).toContain(states['rep-b']); // selon la longueur des mois
    expect(s.representatives.at(-1)!.memberId).toBe('rep-d');

    const read = async (e: Env) => (await call(e, '/api/offers/representative')).json();
    expect(await read(env)).toEqual({ amountMinor: 15000, currency: 'USD', open: true });
    expect(await read(baseEnv(db))).toMatchObject({ open: false });
  });
});

describe('mandat de représentant : lien, paiement, reçu', () => {
  const H = { 'X-Requested-With': 'yodina-admin' };
  const setup = async (status = 'approved', enabled = 1) => {
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO members (${memberCols}) VALUES (${memberCols.split(',').map(() => '?').join(',')})`).bind(...memberValues('pay')),
      db.prepare("UPDATE members SET representation_status = ?1 WHERE id = 'rep-pay'").bind(status),
      db.prepare("UPDATE offers SET amount_minor = 15000, currency = 'USD', enabled = ?1 WHERE code = 'representative'").bind(enabled),
      db.prepare("DELETE FROM orders WHERE id = 'order-fixture-1'"),
      db.prepare("INSERT INTO admin_users (id, email, role, is_active, created_at, updated_at) VALUES ('adm_pay','pay@example.test','manager',1,'x','x') ON CONFLICT DO NOTHING"),
    ]);
    env = { ...env, DEV_ADMIN_EMAIL: 'pay@example.test' };
    return decodeURIComponent((await paymentLink(env, 'rep-pay', 'fr')).split('#t=')[1]!);
  };
  const state = async (token: string) => {
    const res = await call(env, '/api/representative/payment', { body: { token } });
    return { status: res.status, body: (await res.json()) as { open: boolean; totalMinor: number; installments: { status: string; amountMinor: number; receiptNumber: string | null }[] } };
  };
  const checkout = (token: string, over: Record<string, unknown> = {}) =>
    call(env, '/api/representative/checkout', { body: { token, locale: 'fr', termsAccepted: true, ...over } });
  const pays = (n: number, txn: string) => {
    sessions[`session-new-${n}`] = { status: 'PAID', transaction_id: txn, transaction_status: 'SUCCESS' };
    verifyResponse = { status: 'SUCCESS', requested_amount: '75.00', client_fee: '2.25', debited_amount: '77.25', net_amount: '75.00', currency: 'USD' };
  };
  const outbox = async (type: string) => (await db.prepare('SELECT COUNT(*) AS n FROM email_outbox WHERE type = ?1').bind(type).first<{ n: number }>())!.n;

  it('refuse un lien falsifié, un candidat non accepté, des conditions non acceptées et un paiement fermé', async () => {
    const token = await setup('under_review');
    expect((await state(token)).status).toBe(403);
    expect((await checkout(token)).status).toBe(403);
    await setup();
    expect((await state(`${token.slice(0, -3)}abc`)).status).toBe(400);
    expect((await state(`rep-autre.${token.split('.')[1]}`)).status).toBe(400);
    expect((await checkout(token, { termsAccepted: false })).status).toBe(400);
    await setup('approved', 0);
    expect((await checkout(token)).status).toBe(409);
    expect(created).toHaveLength(0);
  });

  it('fait payer les deux tranches, une seule fois chacune, avec un reçu par paiement', async () => {
    const token = await setup();
    expect((await state(token)).body.installments.map((i) => i.status)).toEqual(['due', 'later']);

    // Montant fixé par le serveur ; double clic = même page de paiement.
    const urls = [await checkout(token, { amountMinor: 1 }), await checkout(token)].map((r) => r.json() as Promise<{ url: string }>);
    expect((await urls[0]!).url).toBe('https://pay.saspay.me/checkout/session-new-1');
    expect((await urls[1]!).url).toBe('https://pay.saspay.me/checkout/session-new-1');
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ amount: '75.00', currency: 'USD', fee_charge_mode: 'ADD_ON', return_url: 'http://localhost:5173/fr/representative/payment?done=1' });
    expect(JSON.stringify(created[0])).not.toContain(token);

    pays(1, 'txn-a');
    const one = (await state(token)).body;
    expect(one.installments.map((i) => i.status)).toEqual(['paid', 'due']);
    expect(one.installments[0]!.receiptNumber).toMatch(/^REC-/);
    expect(await outbox('payment_receipt')).toBe(1);

    // Un changement de prix ne touche pas un mandat commencé.
    await db.prepare("UPDATE offers SET amount_minor = 40000 WHERE code = 'representative'").run();
    await checkout(token);
    expect(created[1]).toMatchObject({ amount: '75.00' });
    pays(2, 'txn-b');
    expect((await state(token)).body.installments.map((i) => i.status)).toEqual(['paid', 'paid']);
    await state(token);
    expect(await outbox('payment_receipt')).toBe(2);
    expect((await checkout(token)).status).toBe(409);
    expect(await paymentCount()).toBe(2);
  });

  it('bloque un second paiement si SasPay annonce un montant inattendu, et le signale', async () => {
    const token = await setup();
    await checkout(token);
    pays(1, 'txn-c');
    verifyResponse = { ...verifyResponse, requested_amount: '10.00' };
    expect((await state(token)).body.installments[0]!.status).toBe('review');
    expect((await checkout(token)).status).toBe(409);
    expect(await paymentCount()).toBe(0);
    const s = (await (await call(env, '/api/admin/finance')).json()) as { notificationsToCheck: number };
    expect(s.notificationsToCheck).toBe(1);
  });

  it('n’accepte plus la 2e tranche une fois les délais dépassés', async () => {
    const token = await setup();
    await checkout(token);
    pays(1, 'txn-d');
    await state(token);
    const old = new Date(Date.now() - 80 * 86_400_000).toISOString();
    await db.prepare('UPDATE payments SET verified_at = ?1').bind(old).run();
    expect(new Date(secondInstallmentDates(old).graceEndsAt).getTime()).toBeLessThan(Date.now());
    expect((await state(token)).body.installments[1]!.status).toBe('expired');
    expect((await checkout(token)).status).toBe(409);
  });

  it('signale une panne de SasPay sans laisser de commande bloquée', async () => {
    const token = await setup();
    env = { ...env, SASPAY_API_BASE: 'https://panne.fixture.test' };
    expect((await checkout(token)).status).toBe(502);
    env = { ...env, SASPAY_API_BASE: API_BASE };
    expect((await checkout(token)).status).toBe(200);
  });

  it('envoie le lien à l’acceptation du candidat, et seulement si le paiement est ouvert', async () => {
    const accept = () => call(env, '/api/admin/members/rep-pay', { method: 'PATCH', body: { representationStatus: 'approved' }, headers: H });
    const link = () => call(env, '/api/admin/members/rep-pay/payment-link', { method: 'POST', body: {}, headers: H });
    await setup('under_review', 0);
    expect((await link()).status).toBe(409);
    expect((await accept()).status).toBe(200);
    expect(await outbox('payment_link')).toBe(0);
    expect((await link()).status).toBe(409);
    await setup('under_review');
    await accept();
    expect(await outbox('payment_link')).toBe(1);
    const res = (await (await link()).json()) as { url: string; emailQueued: boolean };
    expect(res.url).toContain('/fr/representative/payment#t=');
    expect(res.emailQueued).toBe(false); // déjà envoyé à l'instant
  });
});
