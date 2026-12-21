import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseEnv, createDb } from './helpers';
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
      if (String(url).startsWith(`${API_BASE}/payments/${TXN}/verify/`)) {
        if (!verifyResponse) return new Response('{}', { status: 500 });
        return new Response(JSON.stringify({ data: verifyResponse }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    }),
  );
  await db.batch([
    db.prepare('DELETE FROM webhook_events'),
    db.prepare('DELETE FROM payments'),
    db.prepare('DELETE FROM orders'),
    db.prepare("UPDATE offers SET enabled = 0"),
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
});
