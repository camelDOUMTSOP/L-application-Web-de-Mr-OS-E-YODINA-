import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  isHandledEvent,
  SASPAY_TOLERANCE_SECONDS,
  verifySasPaySignature,
} from '../src/services/sasPayWebhook';

// Notification FABRIQUÉE pour les tests : aucun paiement réel, aucun appel à SasPay.
const SECRET = 'whsec_test_fixture_only';
const NOW = 1_800_000_000;
const body = JSON.stringify({
  event: 'transaction.success',
  data: { id: 'fixture-1', reference: 'TXN-FIXTURE', status: 'SUCCESS', charged: '25625.00', net_amount: '25000.00' },
});

function sign(raw: string, ts: string, secret = SECRET): string {
  return createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
}

describe('vérification des notifications SasPay', () => {
  it('accepte une signature correcte dans la fenêtre de 5 minutes', () => {
    const ts = String(NOW - 30);
    const r = verifySasPaySignature({ rawBody: body, signature: sign(body, ts), timestamp: ts, secret: SECRET, nowSeconds: NOW });
    expect(r).toEqual({ ok: true });
  });

  it('refuse un corps modifié', () => {
    const ts = String(NOW);
    const tampered = body.replace('25000.00', '1.00');
    const r = verifySasPaySignature({ rawBody: tampered, signature: sign(body, ts), timestamp: ts, secret: SECRET, nowSeconds: NOW });
    expect(r).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('refuse une signature faite avec un autre secret', () => {
    const ts = String(NOW);
    const r = verifySasPaySignature({
      rawBody: body,
      signature: sign(body, ts, 'autre_secret'),
      timestamp: ts,
      secret: SECRET,
      nowSeconds: NOW,
    });
    expect(r).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('refuse un horodatage trop ancien (rejeu)', () => {
    const ts = String(NOW - SASPAY_TOLERANCE_SECONDS - 1);
    const r = verifySasPaySignature({ rawBody: body, signature: sign(body, ts), timestamp: ts, secret: SECRET, nowSeconds: NOW });
    expect(r).toEqual({ ok: false, reason: 'timestamp_out_of_range' });
  });

  it('refuse un horodatage trop lointain dans le futur', () => {
    const ts = String(NOW + SASPAY_TOLERANCE_SECONDS + 1);
    const r = verifySasPaySignature({ rawBody: body, signature: sign(body, ts), timestamp: ts, secret: SECRET, nowSeconds: NOW });
    expect(r).toEqual({ ok: false, reason: 'timestamp_out_of_range' });
  });

  it('refuse un en-tête absent ou un horodatage non numérique', () => {
    expect(verifySasPaySignature({ rawBody: body, signature: null, timestamp: '1', secret: SECRET, nowSeconds: NOW }).ok).toBe(false);
    expect(verifySasPaySignature({ rawBody: body, signature: 'ab', timestamp: 'abc', secret: SECRET, nowSeconds: NOW }).ok).toBe(false);
  });

  it('ne traite que les événements de paiement prévus', () => {
    expect(isHandledEvent('transaction.success')).toBe(true);
    expect(isHandledEvent('settlement.success')).toBe(false);
    expect(isHandledEvent('webhook.test')).toBe(false);
  });
});
