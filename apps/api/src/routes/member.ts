import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { z } from 'zod';
import {
  fieldErrors,
  joinCommunitySchema,
  lessonSchema,
  loginRequestSchema,
  loginTokenSchema,
  memberMessageSchema,
  memberProfileSchema,
  participationSchema,
  postSchema,
  representativeReportSchema,
  type MemberPayments,
} from '@yodina/shared';
import type { AppBindings } from '../env';
import { HttpError, badRequest, forbidden, notFound, tooManyRequests, unauthorized } from '../lib/errors';
import { newId } from '../lib/ids';
import { normalizeEmail } from '../lib/normalize';
import { rateLimit, readJson, requireTrustedWrite } from '../middleware/security';
import { verifyTurnstile } from '../middleware/turnstile';
import { getMe, joinCommunity, listMemberMessages, listMemberPayments, listNotifications, markNotificationsSeen, updateProfileStatements } from '../repositories/account';
import { countRecentPosts, createPost, deleteOwnPost, listDirectory, listThreads, reportPost } from '../repositories/community';
import { insertMessageStatement } from '../repositories/contact';
import { getPublished, listMemberContents, setLesson, setParticipation } from '../repositories/contents';
import { enqueueStatement, recentlyQueued } from '../repositories/outbox';
import { getSpace, saveReport } from '../repositories/representatives';
import { processOutbox } from '../services/email';
import { LINK_MINUTES, SESSION_DAYS, closeAllSessions, closeSession, createLoginLink, findLoginMember, openSession, sessionMember } from '../services/memberSession';
import { isPaymentOpen, paymentLink } from '../services/representativePayment';

type Bindings = AppBindings & { Variables: { member: { id: string; approved: boolean } } };
export const memberRoutes = new Hono<Bindings>();

const COOKIE = 'yodina_member';
const cookieOptions = (c: Context<Bindings>) => ({
  path: '/api/member',
  httpOnly: true,
  sameSite: 'Lax' as const,
  secure: c.env.PUBLIC_SITE_URL.startsWith('https:'),
});

async function parse<S extends z.ZodType>(c: Context<Bindings>, schema: S): Promise<z.output<S>> {
  const input = await readJson(c);
  const r = schema.safeParse(input);
  if (!r.success) throw badRequest('validation_error', fieldErrors(r.error, input));
  return r.data;
}

memberRoutes.use('*', requireTrustedWrite);

// ——— Connexion ———

/** Réponse toujours identique : elle ne révèle jamais si une adresse est inscrite. */
memberRoutes.post('/login', rateLimit('member-login'), async (c) => {
  const { email, turnstileToken } = await parse(c, loginRequestSchema);
  await verifyTurnstile(c.env, turnstileToken, c.req.header('CF-Connecting-IP'));
  c.executionCtx.waitUntil(
    (async () => {
      const db = c.env.DB;
      const member = await findLoginMember(db, normalizeEmail(email));
      if (!member || (await recentlyQueued(db, member.email, 'member_login', new Date(Date.now() - 2 * 60_000).toISOString()))) return;
      const mail = enqueueStatement(db, { type: 'member_login', to: member.email, memberId: member.id, refId: await createLoginLink(db, member.id, LINK_MINUTES.member), locale: member.locale });
      await mail.stmt.run();
      await processOutbox(c.env, [mail.id]);
    })(),
  );
  return c.json({ ok: true });
});

memberRoutes.post('/session', rateLimit('member-session'), async (c) => {
  const parsed = loginTokenSchema.safeParse(await readJson(c));
  const session = parsed.success ? await openSession(c.env, parsed.data.token) : null;
  if (!session) throw new HttpError(400, 'invalid_token', 'Invalid token');
  setCookie(c, COOKIE, session, { ...cookieOptions(c), maxAge: SESSION_DAYS * 86_400 });
  return c.json({ ok: true });
});

memberRoutes.post('/logout', async (c) => {
  const session = getCookie(c, COOKIE);
  if (session) await closeSession(c.env.DB, session);
  deleteCookie(c, COOKIE, cookieOptions(c));
  return c.json({ ok: true });
});

const requireMember: MiddlewareHandler<Bindings> = async (c, next) => {
  const session = getCookie(c, COOKIE);
  const member = session ? await sessionMember(c.env.DB, session) : null;
  if (!member) throw unauthorized();
  c.set('member', member);
  return next();
};
memberRoutes.use('*', requireMember);

memberRoutes.post('/logout-all', async (c) => {
  await closeAllSessions(c.env.DB, c.get('member').id);
  deleteCookie(c, COOKIE, cookieOptions(c));
  return c.json({ ok: true });
});

// ——— Profil ———

memberRoutes.get('/me', async (c) => c.json(await getMe(c.env.DB, c.get('member').id)));

memberRoutes.patch('/profile', async (c) => {
  const data = await parse(c, memberProfileSchema);
  const { id } = c.get('member');
  const before = await getMe(c.env.DB, id);
  const stmts = updateProfileStatements(c.env.DB, id, data);
  // Les communications ne reprennent qu'après confirmation par e-mail, comme à l'inscription.
  const optin = data.marketingConsent && !before.profile.marketingConsent ? enqueueStatement(c.env.DB, { type: 'marketing_optin', to: before.email, memberId: id, locale: data.locale }) : null;
  if (optin) stmts.push(optin.stmt);
  await c.env.DB.batch(stmts);
  if (optin) c.executionCtx.waitUntil(processOutbox(c.env, [optin.id]));
  return c.json(await getMe(c.env.DB, id));
});

// ——— Formations, événements, ressources, actualités ———

memberRoutes.get('/contents', async (c) => c.json({ items: await listMemberContents(c.env.DB, c.get('member').id) }));

memberRoutes.post('/contents/:id/participation', async (c) => {
  const { registered } = await parse(c, participationSchema);
  const content = await getPublished(c.env.DB, c.req.param('id'));
  if (!content || (content.kind !== 'training' && content.kind !== 'event')) throw notFound();
  if (content.kind === 'event' && (content.endsAt ?? content.startsAt ?? '') < new Date().toISOString()) throw new HttpError(409, 'event_over', 'Event over');
  await setParticipation(c.env.DB, c.get('member').id, content.id, registered);
  return c.json({ items: await listMemberContents(c.env.DB, c.get('member').id) });
});

memberRoutes.post('/contents/:id/lessons/:lesson', async (c) => {
  const { done } = await parse(c, lessonSchema);
  const content = await getPublished(c.env.DB, c.req.param('id'));
  const lesson = content?.lessons.find((l) => l.id === c.req.param('lesson'));
  if (!content || !lesson) throw notFound();
  await setLesson(c.env.DB, c.get('member').id, content, lesson.id, done);
  return c.json({ items: await listMemberContents(c.env.DB, c.get('member').id) });
});

// ——— Notifications, paiements, messages ———

memberRoutes.get('/notifications', async (c) => c.json({ items: await listNotifications(c.env.DB, c.get('member').id) }));
memberRoutes.post('/notifications/seen', async (c) => {
  await markNotificationsSeen(c.env.DB, c.get('member').id);
  return c.json({ ok: true });
});

memberRoutes.get('/payments', async (c) => {
  const me = await getMe(c.env.DB, c.get('member').id);
  const payable = me.representationStatus === 'approved' && (await isPaymentOpen(c.env));
  return c.json<MemberPayments>({
    items: await listMemberPayments(c.env.DB, c.get('member').id),
    paymentUrl: payable ? await paymentLink(c.env, c.get('member').id, me.profile.locale) : null,
  });
});

memberRoutes.get('/messages', async (c) => c.json({ items: await listMemberMessages(c.env.DB, c.get('member').id) }));
memberRoutes.post('/messages', rateLimit('member-message'), async (c) => {
  const data = await parse(c, memberMessageSchema);
  const db = c.env.DB;
  const memberId = c.get('member').id;
  const me = await getMe(db, memberId);
  const id = newId();
  const stmts = [
    insertMessageStatement(db, id, { name: me.fullName, email: me.email, ...data, locale: me.profile.locale }),
    db.prepare('UPDATE contact_messages SET member_id = ?2 WHERE id = ?1').bind(id, memberId),
  ];
  const mail = c.env.CONTACT_NOTIFY_EMAIL ? enqueueStatement(db, { type: 'contact_notification', to: c.env.CONTACT_NOTIFY_EMAIL, refId: id, locale: me.profile.locale }) : null;
  if (mail) stmts.push(mail.stmt);
  await db.batch(stmts);
  if (mail) c.executionCtx.waitUntil(processOutbox(c.env, [mail.id]));
  return c.json({ items: await listMemberMessages(db, memberId) }, 201);
});

// ——— Communauté : réservée aux membres approuvés qui ont accepté les règles ———

memberRoutes.post('/community/join', async (c) => {
  const { displayName } = await parse(c, joinCommunitySchema);
  const { id } = c.get('member');
  const me = await getMe(c.env.DB, id);
  if (me.community === 'needs_approval' || me.community === 'blocked') throw forbidden(me.community);
  await joinCommunity(c.env.DB, id, displayName);
  return c.json(await getMe(c.env.DB, id));
});

const requireCommunity: MiddlewareHandler<Bindings> = async (c, next) => {
  const { community } = await getMe(c.env.DB, c.get('member').id);
  if (community !== 'open') throw forbidden(community);
  return next();
};

const THREADS = 15;
const POSTS_PER_HOUR = 20;

memberRoutes.get('/community/posts', requireCommunity, async (c) => {
  const items = await listThreads(c.env.DB, c.get('member').id, c.req.query('before') ?? null, THREADS + 1);
  return c.json({ items: items.slice(0, THREADS), more: items.length > THREADS });
});
memberRoutes.post('/community/posts', requireCommunity, async (c) => {
  const { body, parentId } = await parse(c, postSchema);
  const { id } = c.get('member');
  if ((await countRecentPosts(c.env.DB, id, new Date(Date.now() - 3_600_000).toISOString())) >= POSTS_PER_HOUR) throw tooManyRequests();
  if (!(await createPost(c.env.DB, id, body, parentId))) throw notFound();
  return c.json({ ok: true }, 201);
});
memberRoutes.post('/community/posts/:id/delete', async (c) => {
  if (!(await deleteOwnPost(c.env.DB, c.get('member').id, c.req.param('id')))) throw notFound();
  return c.json({ ok: true });
});
memberRoutes.post('/community/posts/:id/report', requireCommunity, async (c) => {
  if (!(await reportPost(c.env.DB, c.get('member').id, c.req.param('id')))) throw notFound();
  return c.json({ ok: true });
});
memberRoutes.get('/directory', requireCommunity, async (c) => c.json({ items: await listDirectory(c.env.DB) }));

// ——— Représentant en exercice ———

memberRoutes.get('/representative', async (c) => {
  const space = await getSpace(c.env.DB, c.get('member').id);
  if (!space) throw forbidden('not_representative');
  return c.json(space);
});
memberRoutes.post('/representative/reports', async (c) => {
  const data = await parse(c, representativeReportSchema);
  const { id } = c.get('member');
  if (!(await getSpace(c.env.DB, id))) throw forbidden('not_representative');
  if (data.month > new Date().toISOString().slice(0, 7)) throw badRequest('validation_error', { month: 'invalid_value' });
  if (!(await saveReport(c.env.DB, id, data))) throw new HttpError(409, 'already_reviewed', 'Report already reviewed');
  return c.json(await getSpace(c.env.DB, id), 201);
});
