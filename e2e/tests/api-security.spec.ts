import { expect, test } from '@playwright/test';
import { API, WEB_ORIGIN, register, registrationPayload } from './helpers';

test.describe('API — sécurité et inscriptions (bout en bout, base D1 réelle)', () => {
  test('inscription valide, puis doublon neutre', async ({ request }) => {
    const first = await register(request);
    expect(first.res.status()).toBe(201);
    const body = await first.res.json();
    expect(body.outcome).toBe('created');
    expect(body.memberCode).toMatch(/^YOD-/);

    const dup = await request.post(`${API}/api/registrations`, {
      data: { ...first.data, fullName: 'Autre personne' },
      headers: { Origin: WEB_ORIGIN },
    });
    expect(dup.status()).toBe(200);
    expect(await dup.json()).toEqual({ outcome: 'duplicate' });
  });

  test('données invalides refusées avec codes d’erreur', async ({ request }) => {
    const res = await request.post(`${API}/api/registrations`, {
      data: registrationPayload({ email: 'x', whatsapp: '1', programs: [] }),
      headers: { Origin: WEB_ORIGIN },
    });
    expect(res.status()).toBe(400);
    const { error } = await res.json();
    expect(error.fields).toMatchObject({ email: 'invalid_email', whatsapp: 'invalid_phone', programs: 'required' });
  });

  test('origine étrangère ou absente refusée (CSRF)', async ({ request }) => {
    const evil = await request.post(`${API}/api/registrations`, { data: registrationPayload(), headers: { Origin: 'https://evil.example' } });
    expect(evil.status()).toBe(403);
    const none = await request.post(`${API}/api/registrations`, { data: registrationPayload() });
    expect(none.status()).toBe(403);
  });

  test('aucun endpoint public ne liste des membres', async ({ request }) => {
    for (const path of ['/api/members', '/api/registrations']) {
      const res = await request.get(`${API}${path}`);
      expect([404, 405]).toContain(res.status());
    }
  });

  test('en-têtes de sécurité présents', async ({ request }) => {
    const res = await request.get(`${API}/api/health`);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['strict-transport-security']).toBeTruthy();
    expect(res.headers()['cache-control']).toBe('no-store');
  });

  test('mutation admin sans en-tête anti-CSRF refusée', async ({ request }) => {
    const { res } = await register(request);
    expect(res.status()).toBe(201);
    const list = await (await request.get(`${API}/api/admin/members?pageSize=5`)).json();
    const id = list.items[0].id;
    const bad = await request.patch(`${API}/api/admin/members/${id}`, {
      data: { status: 'approved' },
      headers: { Origin: 'http://localhost:4174' },
    });
    expect(bad.status()).toBe(403);
  });
});
