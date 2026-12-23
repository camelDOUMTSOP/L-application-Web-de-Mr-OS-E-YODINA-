import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseEnv, call, createDb } from './helpers';
import { app } from '../src/index';
import type { Env } from '../src/env';

// Toutes les notifications ici sont FABRIQUÉES. Aucun appel réel à SasPay : l'API est simulée.
const SECRET = 'whsec_fixture_only';
const API_BASE = 'https://sasapay.fixture.test/api/v1';
const REF = 'ORDER-FIXTURE-1';
const TXN = 'txn-fixture-1';

let mf: { dispose: () => Promise<void> };
let db: D1Database;
let env: Env;
let verifyResponse: Record<string, unknown> | null;

beforeAll(async () => {
  ({ mf, db } = await createDb());
});
afterAll(async () => {
  await mf.dispose();
});

beforeEach(async () => {
  verifyResponse = { status: 'SUCCESS', amount: '25000.00', currency: 'XOF' };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (/\/payments\/txn-fixture-\d\/verify\/$/.test(String(url))) {
        if (!verifyResponse) return new Response('{}', { status: 500 });
        return new Response(JSON.stringify({ data: verifyResponse }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    }),
  );
  await db.batch([
    db.prepare('DELETE FROM webhook_events'),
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

function notification(over: Partial<{ event: string; id: string; reference: string }> = {}) {
  return JSON.stringify({
    event: over.event ?? 'transaction.success',
    data: {
      id: over.id ?? TXN,
      reference: over.reference ?? REF,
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
    verifyResponse = { status: 'SUCCESS', amount: '1.00', currency: 'XOF' };
    const body = notification();
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(403);
    expect(await orderStatus()).toBe('PENDING');
    expect(await paymentCount()).toBe(0);
  });

  it('refuse si la devise revérifiée diffère de la commande', async () => {
    verifyResponse = { status: 'SUCCESS', amount: '25000.00', currency: 'USD' };
    const body = notification();
    const res = await post(body, signedHeaders(body));
    expect(res.status).toBe(403);
    expect(await orderStatus()).toBe('PENDING');
  });

  it('ne crédite pas si la revérification indique un échec', async () => {
    verifyResponse = { status: 'FAILED', amount: '25000.00', currency: 'XOF' };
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
    verifyResponse = { status: 'SUCCESS', amount: '25000.00', currency: 'XOF' };
    expect((await post(body, signedHeaders(body))).status).toBe(200);
    expect(await orderStatus()).toBe('PAID');
    expect(await paymentCount()).toBe(1);
  });

  it('marque la commande échouée si SasPay confirme, sans jamais dégrader une commande payée', async () => {
    verifyResponse = { status: 'FAILED', amount: '25000.00', currency: 'XOF' };
    const failed = notification({ event: 'transaction.failed' });
    await post(failed, signedHeaders(failed));
    expect(await orderStatus()).toBe('FAILED');

    verifyResponse = { status: 'SUCCESS', amount: '25000.00', currency: 'XOF' };
    const ok = notification({ id: 'txn-fixture-2' });
    await post(ok, signedHeaders(ok));
    expect(await orderStatus()).toBe('PAID');

    verifyResponse = { status: 'CANCELLED', amount: '25000.00', currency: 'XOF' };
    const late = notification({ event: 'transaction.cancelled', id: 'txn-fixture-3' });
    await post(late, signedHeaders(late));
    expect(await orderStatus()).toBe('PAID');
  });

  it('enregistre un second versement pour la même commande (argent reçu, à rembourser)', async () => {
    for (const id of [TXN, 'txn-fixture-2']) {
      const body = notification({ id });
      expect((await post(body, signedHeaders(body))).status).toBe(200);
    }
    expect(await paymentCount()).toBe(2);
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
    const body = notification({ reference: 'INCONNUE' });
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
