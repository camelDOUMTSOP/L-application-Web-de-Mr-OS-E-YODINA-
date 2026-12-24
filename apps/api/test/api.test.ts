import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { OFFICIAL_CONTACTS } from '@yodina/shared';
import { baseEnv, call, createDb, validRegistration } from './helpers';
import type { Env } from '../src/env';

let mf: { dispose: () => Promise<void> };
let db: D1Database;
let env: Env;
let sentEmails: { to: string[]; subject: string; html: string }[];

beforeAll(async () => {
  ({ mf, db } = await createDb());
  env = baseEnv(db);
});
afterAll(async () => {
  await mf.dispose();
});

beforeEach(async () => {
  sentEmails = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).startsWith('https://api.resend.com/emails')) {
        sentEmails.push(JSON.parse(String(init?.body)));
        return new Response('{"id":"x"}', { status: 200 });
      }
      return new Response('{}', { status: 404 });
    }),
  );
  await db.batch([
    db.prepare('DELETE FROM email_outbox'),
    db.prepare('DELETE FROM contact_messages'),
    db.prepare('DELETE FROM testimonials'),
    db.prepare('DELETE FROM members'),
  ]);
});

const memberCount = async () => (await db.prepare('SELECT COUNT(*) AS n FROM members').first<{ n: number }>())!.n;

describe('POST /api/registrations', () => {
  it('enregistre un membre, ses choix, et envoie l’email de confirmation', async () => {
    const res = await call(env, '/api/registrations', { body: validRegistration() });
    expect(res.status).toBe(201);
    const json = (await res.json()) as { outcome: string; memberCode: string; programs: string[] };
    expect(json.outcome).toBe('created');
    expect(json.memberCode).toMatch(/^YOD-[A-Z0-9]{8}$/);
    expect(json.programs).toEqual(['personal_development', 'digital_technology']);

    const m = await db.prepare('SELECT * FROM members').first<Record<string, unknown>>();
    expect(m).toMatchObject({ full_name: 'Awa Diallo', country: 'CD', whatsapp_e164: '+243970212187', status: 'pending', representation_status: 'none', locale: 'fr' });
    expect((await db.prepare('SELECT COUNT(*) AS n FROM member_choices').first<{ n: number }>())!.n).toBe(5);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM member_programs').first<{ n: number }>())!.n).toBe(2);

    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]!.to).toEqual(['awa@example.test']);
    expect(sentEmails[0]!.html).toContain(json.memberCode);
    expect(sentEmails[0]!.html).toContain(OFFICIAL_CONTACTS.whatsappGroup.replace(/&/g, '&amp;'));
    const ob = await db.prepare('SELECT status FROM email_outbox').first<{ status: string }>();
    expect(ob!.status).toBe('sent');
  });

  it('refuse les données invalides avec des codes d’erreur par champ', async () => {
    const res = await call(env, '/api/registrations', { body: validRegistration({ email: 'oups', whatsapp: '12', programs: [] }) });
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: { code: string; fields: Record<string, string> } };
    expect(json.error.code).toBe('validation_error');
    expect(json.error.fields).toMatchObject({ email: 'invalid_email', whatsapp: 'invalid_phone', programs: 'required' });
    expect(await memberCount()).toBe(0);
  });

  it('exige les consentements obligatoires', async () => {
    const res = await call(env, '/api/registrations', { body: validRegistration({ privacyAccepted: false }) });
    expect(res.status).toBe(400);
    expect(await memberCount()).toBe(0);
  });

  it('exige les champs de représentation si la réponse est positive', async () => {
    const res = await call(env, '/api/registrations', { body: validRegistration({ representationInterest: 'yes_city' }) });
    expect(res.status).toBe(400);
    const ok = await call(env, '/api/registrations', {
      body: validRegistration({
        representationInterest: 'yes_city',
        representationCountry: 'RDC',
        representationCity: 'Beni',
        representationMotivation: 'Aider',
        representationExperience: 'Association de quartier',
        representationContribution: 'Organiser des rencontres',
      }),
    });
    expect(ok.status).toBe(201);
    const m = await db.prepare('SELECT representation_status FROM members').first<{ representation_status: string }>();
    expect(m!.representation_status).toBe('interested');
  });

  it('gère les doublons de façon neutre, sans créer de second membre', async () => {
    await call(env, '/api/registrations', { body: validRegistration() });
    sentEmails.length = 0;
    const res = await call(env, '/api/registrations', { body: validRegistration({ email: '  AWA@Example.TEST ', fullName: 'Autre Nom' }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ outcome: 'duplicate' });
    expect(await memberCount()).toBe(1);
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]!.subject).toMatch(/déjà inscrit/);
    // 2e doublon dans les 24 h : pas de nouvel email (anti-spam)
    sentEmails.length = 0;
    await call(env, '/api/registrations', { body: validRegistration() });
    expect(sentEmails).toHaveLength(0);
  });

  it('envoie l’email de double opt-in seulement si le consentement marketing est donné', async () => {
    await call(env, '/api/registrations', { body: validRegistration({ marketingConsent: true }) });
    expect(sentEmails).toHaveLength(2);
    const optin = sentEmails.find((e) => /Confirmez|Confirm that/.test(e.subject))!;
    const token = decodeURIComponent(/token=([^"&\s]+)/.exec(optin.html)![1]!);

    const bad = await call(env, '/api/marketing/confirm', { body: { token: `${token}x` } });
    expect(bad.status).toBe(400);
    expect((await call(env, '/api/marketing/confirm', { body: { token } })).status).toBe(200);
    let m = await db.prepare('SELECT marketing_consent, marketing_confirmed_at FROM members').first<Record<string, unknown>>();
    expect(m!.marketing_confirmed_at).toBeTruthy();
    expect((await call(env, '/api/marketing/unsubscribe', { body: { token } })).status).toBe(200);
    m = await db.prepare('SELECT marketing_consent, marketing_unsubscribed_at FROM members').first<Record<string, unknown>>();
    expect(m).toMatchObject({ marketing_consent: 0 });
    expect(m!.marketing_unsubscribed_at).toBeTruthy();
  });

  it('inscription valide même si l’envoi d’email échoue (reste en boîte d’envoi)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('err', { status: 500 })));
    const res = await call(env, '/api/registrations', { body: validRegistration() });
    expect(res.status).toBe(201);
    const ob = await db.prepare('SELECT status, attempts FROM email_outbox').first<{ status: string; attempts: number }>();
    expect(ob).toMatchObject({ status: 'failed', attempts: 1 });
  });

  it('protège contre le CSRF : origine absente ou inconnue refusée', async () => {
    expect((await call(env, '/api/registrations', { body: validRegistration(), origin: null })).status).toBe(403);
    expect((await call(env, '/api/registrations', { body: validRegistration(), origin: 'https://evil.example' })).status).toBe(403);
    expect(await memberCount()).toBe(0);
  });

  it('refuse un JSON invalide et vérifie Turnstile en production', async () => {
    const res = await app_raw(env, 'not json');
    expect(res.status).toBe(400);
    const prod = baseEnv(db, { ENVIRONMENT: 'production', TURNSTILE_BYPASS: 'true', TURNSTILE_SECRET_KEY: 's', PUBLIC_SITE_URL: 'https://yodina.example' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"success":false}', { status: 200 })));
    const r = await call(prod, '/api/registrations', { body: validRegistration(), origin: 'https://yodina.example' });
    expect(r.status).toBe(403);
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe('turnstile_failed');
    expect(await memberCount()).toBe(0);
  });

  it('Turnstile : une panne passagère est rejouée avec la même clé, sans transmettre l’IP', async () => {
    const prod = baseEnv(db, { TURNSTILE_BYPASS: 'false', TURNSTILE_SECRET_KEY: 's', RESEND_API_KEY: '' });
    const bodies: URLSearchParams[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(new URLSearchParams(String(init.body)));
      if (bodies.length === 1) throw new Error('réseau');
      return new Response('{"success":true}', { status: 200 });
    }));
    expect((await call(prod, '/api/registrations', { body: validRegistration(), headers: { 'CF-Connecting-IP': '192.0.2.1' } })).status).toBe(201);
    expect(bodies[0]!.get('idempotency_key')).toBe(bodies[1]!.get('idempotency_key'));
    expect(bodies[0]!.has('remoteip')).toBe(false);
  });

  it('applique la limitation de débit', async () => {
    const limited = baseEnv(db, { RATE_LIMITER: { limit: async () => ({ success: false }) } as unknown as RateLimit });
    expect((await call(limited, '/api/registrations', { body: validRegistration() })).status).toBe(429);
  });

  it('résiste aux injections SQL dans les champs texte (requêtes préparées)', async () => {
    const evil = "Robert'); DROP TABLE members;--";
    const res = await call(env, '/api/registrations', { body: validRegistration({ fullName: evil, city: evil }) });
    expect(res.status).toBe(201);
    const m = await db.prepare('SELECT full_name FROM members').first<{ full_name: string }>();
    expect(m!.full_name).toBe(evil);
  });
});

async function app_raw(e: Env, raw: string) {
  const { app } = await import('../src/index');
  return app.fetch(
    new Request('https://api.test/api/registrations', { method: 'POST', headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' }, body: raw }),
    e,
    { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext,
  );
}

describe('POST /api/contact + témoignages publics', () => {
  it('enregistre le message et notifie l’administration', async () => {
    const res = await call(env, '/api/contact', {
      body: { name: 'Jean', email: 'jean@example.test', subject: 'Question', message: 'Bonjour, une question <b>importante</b>.', locale: 'fr', turnstileToken: 't' },
    });
    expect(res.status).toBe(201);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM contact_messages').first<{ n: number }>())!.n).toBe(1);
    expect(sentEmails[0]!.to).toEqual(['admin@example.test']);
    expect(sentEmails[0]!.html).not.toContain('<b>importante</b>'); // échappé
  });

  it('ne publie que les témoignages publiés avec consentement', async () => {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("INSERT INTO testimonials (id, display_name, content, locale, publication_consent, status, created_at, updated_at) VALUES ('t1','A','Contenu publié ok','fr',1,'published',?1,?1)").bind(now),
      db.prepare("INSERT INTO testimonials (id, display_name, content, locale, publication_consent, status, created_at, updated_at) VALUES ('t2','B','Brouillon secret','fr',1,'draft',?1,?1)").bind(now),
    ]);
    const res = await call(env, '/api/testimonials?locale=fr');
    const json = (await res.json()) as { items: { id: string }[] };
    expect(json.items.map((i) => i.id)).toEqual(['t1']);
    // Une publication sans consentement est refusée par la base elle-même.
    await expect(
      db.prepare("INSERT INTO testimonials (id, display_name, content, locale, publication_consent, status, created_at, updated_at) VALUES ('t3','C','Sans consentement','fr',0,'published',?1,?1)").bind(now).run(),
    ).rejects.toThrow();
  });
});

describe('API administration', () => {
  const adminEnv = () => baseEnv(db, { DEV_ADMIN_EMAIL: 'boss@example.test' });
  const H = { 'X-Requested-With': 'yodina-admin' };
  const addAdmin = (role: string, email = 'boss@example.test') =>
    db.prepare("INSERT INTO admin_users (id, email, role, is_active, created_at, updated_at) VALUES (?1,?2,?3,1,'x','x') ON CONFLICT(email) DO UPDATE SET role = excluded.role, is_active = 1").bind(`a_${email}`, email, role).run();

  it('refuse l’accès sans identité ou sans être administrateur', async () => {
    expect((await call(env, '/api/admin/me')).status).toBe(401);
    expect((await call(baseEnv(db, { DEV_ADMIN_EMAIL: 'inconnu@example.test' }), '/api/admin/me')).status).toBe(403); // pas dans admin_users
  });

  it('ignore DEV_ADMIN_EMAIL en production', async () => {
    await addAdmin('owner');
    const prod = baseEnv(db, { ENVIRONMENT: 'production', DEV_ADMIN_EMAIL: 'boss@example.test' });
    expect((await call(prod, '/api/admin/me')).status).toBe(401);
  });

  it('liste, filtre, consulte et modifie un membre avec journal d’audit', async () => {
    await addAdmin('owner');
    await call(env, '/api/registrations', { body: validRegistration() });
    await call(env, '/api/registrations', { body: validRegistration({ email: 'b@example.test', fullName: 'Bob Kasa', country: 'FR', profession: 'teacher', programs: ['business_entrepreneurship'] }) });
    const e = adminEnv();

    const list = (await (await call(e, '/api/admin/members?country=FR')).json()) as { total: number; items: { id: string; fullName: string; programs: string[] }[] };
    expect(list.total).toBe(1);
    expect(list.items[0]).toMatchObject({ fullName: 'Bob Kasa', programs: ['business_entrepreneurship'] });
    const byProgram = (await (await call(e, '/api/admin/members?program=personal_development')).json()) as { total: number };
    expect(byProgram.total).toBe(1);
    const search = (await (await call(e, '/api/admin/members?q=bob')).json()) as { total: number };
    expect(search.total).toBe(1);
    const evilSearch = await call(e, "/api/admin/members?q=" + encodeURIComponent("%' OR 1=1 --"));
    expect(((await evilSearch.json()) as { total: number }).total).toBe(0);

    const id = list.items[0]!.id;
    const detail = (await (await call(e, `/api/admin/members/${id}`)).json()) as { interests: string[]; whatsapp: string };
    expect(detail.interests).toEqual(['reading', 'technology']);

    // mutation sans en-tête CSRF → refusée ; avec → acceptée
    expect((await call(e, `/api/admin/members/${id}`, { method: 'PATCH', body: { status: 'approved' } })).status).toBe(403);
    const upd = await call(e, `/api/admin/members/${id}`, { method: 'PATCH', body: { status: 'approved', adminNote: 'Contacté' }, headers: H });
    expect(upd.status).toBe(200);
    expect(((await upd.json()) as { status: string }).status).toBe('approved');

    const audit = (await (await call(e, '/api/admin/audit')).json()) as { items: { action: string; metadata: unknown }[] };
    const actions = audit.items.map((a) => a.action);
    expect(actions).toContain('member.update');
    expect(actions).toContain('member.view');
    expect(JSON.stringify(audit.items)).not.toContain('Contacté'); // la note n'est pas recopiée

    // le journal est en ajout seul
    await expect(db.prepare('DELETE FROM audit_logs').run()).rejects.toThrow(/append-only/);
  });

  it('applique les rôles : viewer lecture seule, pas d’export ni d’audit', async () => {
    await addAdmin('viewer');
    await call(env, '/api/registrations', { body: validRegistration() });
    const e = adminEnv();
    expect((await call(e, '/api/admin/members')).status).toBe(200);
    expect((await call(e, '/api/admin/stats')).status).toBe(200);
    expect((await call(e, '/api/admin/members/export.csv')).status).toBe(403);
    expect((await call(e, '/api/admin/audit')).status).toBe(403);
    const id = ((await (await call(e, '/api/admin/members')).json()) as { items: { id: string }[] }).items[0]!.id;
    expect((await call(e, `/api/admin/members/${id}`, { method: 'PATCH', body: { status: 'approved' }, headers: H })).status).toBe(403);
  });

  it('exporte en CSV en neutralisant les formules, et journalise l’export', async () => {
    await addAdmin('manager');
    await call(env, '/api/registrations', { body: validRegistration({ fullName: '=HYPERLINK("http://evil")', city: 'Beni, Nord-Kivu' }) });
    const res = await call(adminEnv(), '/api/admin/members/export.csv');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // BOM UTF-8 pour Excel
    const csv = new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }).decode(bytes).slice(1);
    expect(csv.startsWith('member_code,')).toBe(true);
    expect(csv).toContain("\"'=HYPERLINK(\"\"http://evil\"\")\"");
    expect(csv).toContain('"Beni, Nord-Kivu"');
    expect(csv).not.toContain('twelve_month_goal');
    const n = await db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action='member.export'").first<{ n: number }>();
    expect(n!.n).toBe(1);
  });

  it('calcule les statistiques', async () => {
    await addAdmin('viewer');
    await call(env, '/api/registrations', { body: validRegistration() });
    await call(env, '/api/registrations', { body: validRegistration({ email: 'c@example.test', country: 'FR' }) });
    const s = (await (await call(adminEnv(), '/api/admin/stats')).json()) as {
      totalMembers: number; byCountry: { key: string; count: number }[]; byProgram: { key: string; count: number }[]; recent: unknown[]; pending: number;
    };
    expect(s.totalMembers).toBe(2);
    expect(s.pending).toBe(2);
    expect(s.byCountry).toEqual([{ key: 'CD', count: 1 }, { key: 'FR', count: 1 }]);
    expect(s.byProgram.find((p) => p.key === 'personal_development')!.count).toBe(2);
    expect(s.recent).toHaveLength(2);
  });

  it('gère les témoignages : publication impossible sans consentement', async () => {
    await addAdmin('manager');
    const e = adminEnv();
    const base = { displayName: 'Marie', content: 'Un témoignage suffisamment long.', locale: 'fr' as const, country: 'RDC' };
    const bad = await call(e, '/api/admin/testimonials', { body: { ...base, publicationConsent: false, status: 'published' }, headers: H });
    expect(bad.status).toBe(400);
    const ok = await call(e, '/api/admin/testimonials', { body: { ...base, publicationConsent: true, status: 'published' }, headers: H });
    expect(ok.status).toBe(201);
    const pub = (await (await call(env, '/api/testimonials')).json()) as { items: unknown[] };
    expect(pub.items).toHaveLength(1);
  });
});
