import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminRepresentatives, CommunityPost, DirectoryEntry, MemberContent, MemberMe, MemberNotification, MemberPayments } from '@yodina/shared';
import type { Env } from '../src/env';
import { queueEventReminders } from '../src/repositories/contents';
import { purgeExpired } from '../src/services/memberSession';
import { baseEnv, call, createDb, validRegistration } from './helpers';

let mf: { dispose: () => Promise<void> };
let db: D1Database;
let env: Env;
let mails: { to: string[]; subject: string; text: string }[];

beforeAll(async () => {
  ({ mf, db } = await createDb());
});
afterAll(async () => {
  await mf.dispose();
});
beforeEach(async () => {
  mails = [];
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => {
    mails.push(JSON.parse(String(init.body)) as (typeof mails)[number]);
    return new Response('{}', { status: 200 });
  }));
  await db.batch(['refunds', 'payments', 'orders', 'email_outbox', 'contact_messages', 'contents', 'members'].map((t) => db.prepare(`DELETE FROM ${t}`)));
  await db.prepare("INSERT OR IGNORE INTO admin_users (id, email, role, is_active, created_at, updated_at) VALUES ('adm-member','member-owner@example.test','owner',1,'x','x'), ('adm-viewer','member-viewer@example.test','viewer',1,'x','x')").run();
  env = baseEnv(db, { DEV_ADMIN_EMAIL: 'member-owner@example.test' });
});

const ADMIN = { 'X-Requested-With': 'yodina-admin' };
const admin = (path: string, method = 'GET', body?: unknown) => call(env, `/api/admin${path}`, { method, body, headers: ADMIN });
const as = (cookie: string, path: string, body?: unknown, method?: string) => call(env, `/api/member${path}`, { body, method, headers: { Cookie: cookie } });
const json = async <T>(r: Response | Promise<Response>) => (await (await r).json()) as T;

async function register(email: string, over: Record<string, unknown> = {}, status = 'approved'): Promise<string> {
  expect((await call(env, '/api/registrations', { body: validRegistration({ email, ...over }) })).status).toBe(201);
  const id = (await db.prepare('SELECT id FROM members WHERE email_normalized = ?1').bind(email).first<{ id: string }>())!.id;
  await db.prepare('UPDATE members SET status = ?2 WHERE id = ?1').bind(id, status).run();
  return id;
}
const tokenOf = (url: string) => decodeURIComponent(url.split('#t=')[1]!);
async function signIn(id: string): Promise<string> {
  const { url } = await json<{ url: string }>(admin(`/members/${id}/access-link`, 'POST', {}));
  const res = await call(env, '/api/member/session', { body: { token: tokenOf(url) } });
  expect(res.status).toBe(200);
  return res.headers.get('Set-Cookie')!.split(';')[0]!;
}
const join = (cookie: string, displayName: string) => as(cookie, '/community/join', { displayName, rulesAccepted: true });
const content = (over: Record<string, unknown> = {}) => ({
  kind: 'training', program: null, titleFr: 'Oser parler', titleEn: null, bodyFr: 'Prendre la parole.', bodyEn: null, url: null, location: null, startsAt: null, endsAt: null,
  lessons: [{ id: crypto.randomUUID(), titleFr: 'Leçon 1', titleEn: null, textFr: 'Texte', textEn: null, url: null }, { id: crypto.randomUUID(), titleFr: 'Leçon 2', titleEn: null, textFr: null, textEn: null, url: 'https://example.test/v' }],
  status: 'published', ...over,
});
const event = (hours: number, over = {}) => content({ kind: 'event', titleFr: 'Rencontre', lessons: [], url: 'https://example.test/visio', startsAt: new Date(Date.now() + hours * 3_600_000).toISOString(), ...over });

describe('Connexion', () => {
  it('lien par e-mail à usage unique, cookie protégé, déconnexion', async () => {
    await register('ana@example.test');
    mails = [];
    expect((await call(env, '/api/member/login', { body: { email: ' Ana@Example.test ', turnstileToken: 't' } })).status).toBe(200);
    expect(mails).toHaveLength(1);
    const token = tokenOf(/http\S+/.exec(mails[0]!.text)![0]);
    const res = await call(env, '/api/member/session', { body: { token } });
    const set = res.headers.get('Set-Cookie')!;
    expect(set).toMatch(/HttpOnly/);
    expect(set).toMatch(/SameSite=Lax/);
    expect((await call(env, '/api/member/session', { body: { token } })).status).toBe(400);
    const cookie = set.split(';')[0]!;
    expect((await json<MemberMe>(as(cookie, '/me'))).email).toBe('ana@example.test');
    // Rien d'utilisable en base : ni jeton de session, ni lien complet.
    const stored = await db.prepare('SELECT token_hash FROM member_sessions').first<{ token_hash: string }>();
    expect(cookie).not.toContain(stored!.token_hash);
    await as(cookie, '/logout', {});
    expect((await as(cookie, '/me')).status).toBe(401);
  });

  it('même réponse pour une adresse inconnue, et pas d’envois répétés', async () => {
    await register('ana@example.test');
    mails = [];
    const known = await call(env, '/api/member/login', { body: { email: 'ana@example.test', turnstileToken: 't' } });
    const unknown = await call(env, '/api/member/login', { body: { email: 'inconnu@example.test', turnstileToken: 't' } });
    expect([known.status, await known.text()]).toEqual([unknown.status, await unknown.text()]);
    await call(env, '/api/member/login', { body: { email: 'ana@example.test', turnstileToken: 't' } });
    expect(mails).toHaveLength(1);
  });

  it('refuse un lien falsifié ou expiré, et coupe l’accès d’un membre refusé ou suspendu', async () => {
    const id = await register('ana@example.test');
    const { url } = await json<{ url: string }>(admin(`/members/${id}/access-link`, 'POST', {}));
    const token = tokenOf(url);
    expect((await call(env, '/api/member/session', { body: { token: `${token.slice(0, -4)}AAAA` } })).status).toBe(400);
    await db.prepare("UPDATE member_login_links SET expires_at = '2020-01-01T00:00:00.000Z'").run();
    expect((await call(env, '/api/member/session', { body: { token } })).status).toBe(400);

    const cookie = await signIn(id);
    await db.prepare("UPDATE members SET status = 'rejected' WHERE id = ?1").bind(id).run();
    expect((await as(cookie, '/me')).status).toBe(401);
    expect((await admin(`/members/${id}/access-link`, 'POST', {})).status).toBe(409);
    await db.prepare("UPDATE members SET status = 'approved' WHERE id = ?1").bind(id).run();
    expect((await as(cookie, '/me')).status).toBe(200);
    await admin(`/members/${id}/account`, 'PATCH', { suspended: true });
    expect((await as(cookie, '/me')).status).toBe(401);
    await admin(`/members/${id}/account`, 'PATCH', { suspended: false });
    expect((await as(cookie, '/me')).status).toBe(401); // la suspension a fermé la session
  });

  it('toutes les pages de l’espace exigent une session ; écriture refusée depuis un autre site', async () => {
    for (const p of ['/me', '/contents', '/notifications', '/payments', '/messages', '/community/posts', '/directory', '/representative']) {
      expect((await call(env, `/api/member${p}`)).status, p).toBe(401);
    }
    const cookie = await signIn(await register('ana@example.test'));
    expect((await call(env, '/api/member/logout-all', { body: {}, headers: { Cookie: cookie }, origin: 'https://autre.example' })).status).toBe(403);
    await db.prepare("UPDATE member_sessions SET expires_at = '2020-01-01T00:00:00.000Z'").run();
    expect((await as(cookie, '/me')).status).toBe(401);
    await purgeExpired(db);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM member_sessions').first<{ n: number }>())!.n).toBe(0);
  });
});

describe('Profil', () => {
  it('modifie ce qui est permis, refuse le reste', async () => {
    const id = await register('ana@example.test');
    const cookie = await signIn(id);
    const { profile } = await json<MemberMe>(as(cookie, '/me'));
    const next = { ...profile, professionOther: '', displayName: 'Ana', bio: '', city: 'Goma', programs: ['business_entrepreneurship'], directoryVisible: false, shareWhatsapp: true };
    mails = [];
    const res = await as(cookie, '/profile', { ...next, marketingConsent: true, email: 'vol@example.test', status: 'approved', fullName: 'X' }, 'PATCH');
    const me = await json<MemberMe>(res);
    expect(me).toMatchObject({ email: 'ana@example.test', fullName: 'Awa Diallo', profile: { city: 'Goma', programs: ['business_entrepreneurship'], shareWhatsapp: false } });
    // Reprise des communications : confirmation par e-mail obligatoire.
    expect(mails).toHaveLength(1);
    expect(await db.prepare('SELECT marketing_consent AS c, marketing_confirmed_at AS d FROM members').first()).toEqual({ c: 1, d: null });
    const bad = await as(cookie, '/profile', { ...next, displayName: '', directoryVisible: true, whatsapp: '12' }, 'PATCH');
    expect((await json<{ error: { fields: unknown } }>(bad)).error.fields).toMatchObject({ whatsapp: 'invalid_phone' });
  });
});

describe('Contenus', () => {
  it('brouillon invisible, publication annoncée une seule fois, formation suivie jusqu’au bout', async () => {
    const cookie = await signIn(await register('ana@example.test'));
    const draft = content({ status: 'draft' });
    const { id } = await json<{ id: string }>(admin('/contents', 'POST', draft));
    expect((await json<{ items: unknown[] }>(as(cookie, '/contents'))).items).toHaveLength(0);
    expect((await as(cookie, `/contents/${id}/participation`, { registered: true })).status).toBe(404);
    await admin(`/contents/${id}`, 'PUT', { ...draft, status: 'published' });
    await admin(`/contents/${id}`, 'PUT', { ...draft, status: 'published', titleFr: 'Oser parler en public' });
    const notes = (await json<{ items: MemberNotification[] }>(as(cookie, '/notifications'))).items;
    expect(notes).toMatchObject([{ kind: 'new_training', titleFr: 'Oser parler en public', unread: true }]);
    expect((await json<MemberMe>(as(cookie, '/me'))).unread).toBe(1);
    await as(cookie, '/notifications/seen', {});
    expect((await json<MemberMe>(as(cookie, '/me'))).unread).toBe(0);

    const step = async (i: number, done: boolean) => (await json<{ items: MemberContent[] }>(as(cookie, `/contents/${id}/lessons/${draft.lessons[i]!.id}`, { done }))).items[0]!;
    expect(await step(0, true)).toMatchObject({ participation: 'registered' });
    expect(await step(1, true)).toMatchObject({ participation: 'completed' });
    expect(await step(1, false)).toMatchObject({ participation: 'registered' });
    expect((await as(cookie, `/contents/${id}/lessons/${crypto.randomUUID()}`, { done: true })).status).toBe(404);
  });

  it('événement : lien réservé aux inscrits, rappel unique, présence, historique', async () => {
    const id = await register('ana@example.test');
    const cookie = await signIn(id);
    const e = event(10);
    const { id: eid } = await json<{ id: string }>(admin('/contents', 'POST', e));
    const mine = async () => (await json<{ items: MemberContent[] }>(as(cookie, '/contents'))).items[0]!;
    expect((await mine()).url).toBeNull();
    await as(cookie, `/contents/${eid}/participation`, { registered: true });
    expect((await mine()).url).toBe('https://example.test/visio');
    await queueEventReminders(db);
    await queueEventReminders(db);
    expect((await json<{ items: MemberNotification[] }>(as(cookie, '/notifications'))).items.filter((n) => n.kind === 'event_tomorrow')).toHaveLength(1);
    expect((await admin(`/contents/${eid}/participants/${id}`, 'PATCH', { status: 'attended' })).status).toBe(200);
    await admin(`/contents/${eid}`, 'PUT', { ...e, status: 'archived' });
    expect(await mine()).toMatchObject({ participation: 'attended' });
    const past = await json<{ id: string }>(admin('/contents', 'POST', event(-5)));
    expect((await as(cookie, `/contents/${past.id}/participation`, { registered: true })).status).toBe(409);
  });

  it('refuse un lien non https, une formation publiée sans leçon ; lecture seule pour un lecteur', async () => {
    for (const bad of [{ url: 'javascript:alert(1)' }, { url: 'http://example.test' }, { lessons: [] }]) expect((await admin('/contents', 'POST', content(bad))).status).toBe(400);
    env = baseEnv(db, { DEV_ADMIN_EMAIL: 'member-viewer@example.test' });
    expect((await admin('/contents')).status).toBe(200);
    expect((await admin('/contents', 'POST', content())).status).toBe(403);
    expect((await admin('/community')).status).toBe(403);
  });
});

describe('Messages et paiements', () => {
  it('la réponse de l’administration arrive dans l’espace du bon membre', async () => {
    const [a, b] = [await signIn(await register('ana@example.test')), await signIn(await register('ben@example.test'))];
    await as(a, '/messages', { subject: 'Une question', message: 'Comment participer ?' });
    const { items } = await json<{ items: { id: string; memberId: string }[] }>(admin('/messages'));
    mails = [];
    expect((await admin(`/messages/${items[0]!.id}/reply`, 'POST', { reply: 'Bienvenue !' })).status).toBe(200);
    expect(mails[0]!.text).toContain('Bienvenue !');
    expect((await json<{ items: unknown[] }>(as(a, '/messages'))).items).toMatchObject([{ reply: 'Bienvenue !' }]);
    expect((await json<{ items: unknown[] }>(as(b, '/messages'))).items).toEqual([]);
    expect((await json<MemberPayments>(as(a, '/payments')))).toEqual({ items: [], paymentUrl: null });
  });
});

describe('Communauté', () => {
  it('réservée aux membres approuvés ayant accepté les règles ; aucune donnée personnelle exposée', async () => {
    const pending = await signIn(await register('attente@example.test', {}, 'pending'));
    expect((await json<MemberMe>(as(pending, '/me'))).community).toBe('needs_approval');
    expect((await join(pending, 'Attente')).status).toBe(403);
    expect((await as(pending, '/community/posts')).status).toBe(403);
    expect((await as(pending, '/directory')).status).toBe(403);

    const a = await signIn(await register('ana@example.test', { fullName: 'Ana Secret' }));
    const b = await signIn(await register('ben@example.test', { fullName: 'Ben Secret' }));
    expect((await as(a, '/community/posts')).status).toBe(403);
    await join(a, 'Ana');
    await join(b, 'Ben');
    await as(a, '/community/posts', { body: 'Bonjour à tous', parentId: null });
    const read = async (c: string) => (await json<{ items: CommunityPost[] }>(as(c, '/community/posts'))).items;
    const [post] = await read(b);
    await as(b, '/community/posts', { body: 'Bienvenue Ana', parentId: post!.id });
    const raw = await (await as(b, '/community/posts')).text();
    for (const secret of ['Secret', 'example.test', '+243', 'memberId']) expect(raw).not.toContain(secret);
    expect((await read(b))[0]).toMatchObject({ author: 'Ana', mine: false, replies: [{ author: 'Ben', mine: true }] });
    expect((await json<{ items: MemberNotification[] }>(as(a, '/notifications'))).items.map((n) => n.kind)).toEqual(['post_reply']);

    // On n'efface que ses propres messages ; un message signalé peut être masqué.
    expect((await as(b, `/community/posts/${post!.id}/delete`, {})).status).toBe(404);
    expect((await as(b, `/community/posts/${post!.id}/report`, {})).status).toBe(200);
    expect((await json<{ items: unknown[] }>(admin('/community?reported=1'))).items).toMatchObject([{ id: post!.id, reports: 1 }]);
    await admin(`/community/${post!.id}`, 'PATCH', { status: 'hidden' });
    expect(await read(b)).toEqual([]);
    await admin(`/community/${post!.id}`, 'PATCH', { status: 'visible' });
    expect((await as(a, `/community/posts/${post!.id}/delete`, {})).status).toBe(200);
    expect((await db.prepare('SELECT body FROM community_posts WHERE id = ?1').bind(post!.id).first<{ body: string }>())!.body).toBe('');
  });

  it('annuaire sur choix du membre, WhatsApp sur choix séparé, exclusion possible', async () => {
    const ida = await register('ana@example.test');
    const a = await signIn(ida);
    const b = await signIn(await register('ben@example.test'));
    await join(a, 'Ana');
    await join(b, 'Ben');
    const dir = async () => (await json<{ items: DirectoryEntry[] }>(as(b, '/directory'))).items;
    expect(await dir()).toEqual([]);
    const { profile } = await json<MemberMe>(as(a, '/me'));
    const save = (over: object) => as(a, '/profile', { ...profile, professionOther: '', bio: '', ...over }, 'PATCH');
    await save({ directoryVisible: true });
    expect(await dir()).toMatchObject([{ displayName: 'Ana', whatsapp: null, isRepresentative: false }]);
    await save({ directoryVisible: true, shareWhatsapp: true });
    expect((await dir())[0]!.whatsapp).toBe('+243970212187');
    await admin(`/members/${ida}/account`, 'PATCH', { communityBlocked: true });
    expect(await dir()).toEqual([]);
    expect((await as(a, '/community/posts', { body: 'Coucou', parentId: null })).status).toBe(403);
    expect((await as(a, '/me')).status).toBe(200);
  });
});

describe('Représentants', () => {
  it('territoire, nombre de membres seulement, rapport mensuel, fin de mandat', async () => {
    const id = await register('rep@example.test', { city: 'Goma' });
    await register('voisin@example.test', { city: ' goma ' });
    await register('loin@example.test', { city: 'Beni' });
    const cookie = await signIn(id);
    const rep = { country: 'CD', city: 'Goma', status: 'active', startsOn: '2026-01-01', endsOn: '2090-12-31' };
    expect((await admin(`/representatives/${id}`, 'PUT', rep)).status).toBe(409);
    expect((await as(cookie, '/representative')).status).toBe(403);
    await db.prepare("UPDATE members SET representation_status = 'approved' WHERE id = ?1").bind(id).run();
    expect((await json<AdminRepresentatives>(admin('/representatives'))).toAssign).toHaveLength(1);
    expect((await admin(`/representatives/${id}`, 'PUT', rep)).status).toBe(200);
    const space = await (await as(cookie, '/representative')).text();
    expect(JSON.parse(space)).toMatchObject({ membersInTerritory: 2 });
    expect(space).not.toContain('voisin');

    const report = { month: '2026-01', activities: 'Rencontre de quartier', participants: 12, needs: '' };
    expect((await as(cookie, '/representative/reports', { ...report, month: '2090-01' })).status).toBe(400);
    expect((await as(cookie, '/representative/reports', report)).status).toBe(201);
    expect((await as(cookie, '/representative/reports', { ...report, participants: 15 })).status).toBe(201);
    const list = await json<AdminRepresentatives>(admin('/representatives'));
    expect(list.items[0]!.reports).toMatchObject([{ participants: 15, reviewedAt: null }]);
    await admin(`/representative-reports/${list.items[0]!.reports[0]!.id}/reviewed`, 'POST', {});
    expect((await as(cookie, '/representative/reports', report)).status).toBe(409);

    await admin(`/representatives/${id}`, 'PUT', { ...rep, startsOn: '2020-01-01', endsOn: '2025-01-01' });
    expect((await as(cookie, '/representative')).status).toBe(403);
  });
});
