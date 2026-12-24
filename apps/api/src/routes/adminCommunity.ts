import { Hono, type Context } from 'hono';
import type { z } from 'zod';
import {
  accountSchema,
  attendanceSchema,
  contentInputSchema,
  fieldErrors,
  messageReplySchema,
  postStatusSchema,
  representativeSchema,
  type AccessLinkResponse,
} from '@yodina/shared';
import type { AppBindings } from '../env';
import { HttpError, badRequest, notFound } from '../lib/errors';
import { nowIso } from '../lib/ids';
import { requireRole } from '../middleware/access';
import { readJson } from '../middleware/security';
import { getAccount, updateAccount } from '../repositories/account';
import { writeAudit } from '../repositories/audit';
import { listAdminPosts, notifyStatement, setPostStatus } from '../repositories/community';
import { getMessage } from '../repositories/contact';
import { getAdminContent, listAdminContents, listParticipants, saveContent, setAttendance } from '../repositories/contents';
import { getMemberDetail } from '../repositories/members';
import { enqueueStatement, recentlyQueued } from '../repositories/outbox';
import { listRepresentatives, markReportReviewed, saveRepresentative } from '../repositories/representatives';
import { processOutbox } from '../services/email';
import { LINK_MINUTES, canSignIn, createLoginLink, loginUrl } from '../services/memberSession';

/** Phase 3. Monté sous /api/admin : l'authentification et l'anti-CSRF sont déjà appliqués par `adminRoutes`. */
export const adminCommunityRoutes = new Hono<AppBindings>();
const manager = requireRole('manager');

async function parse<S extends z.ZodType>(c: Context<AppBindings>, schema: S): Promise<z.output<S>> {
  const input = await readJson(c);
  const r = schema.safeParse(input);
  if (!r.success) throw badRequest('validation_error', fieldErrors(r.error, input));
  return r.data;
}

// ——— Contenus ———

adminCommunityRoutes.get('/contents', async (c) => c.json({ items: await listAdminContents(c.env.DB) }));

adminCommunityRoutes.post('/contents', manager, async (c) => {
  const id = await saveContent(c.env.DB, null, await parse(c, contentInputSchema));
  const saved = await getAdminContent(c.env.DB, id);
  await writeAudit(c.env.DB, c.get('admin'), 'content.create', 'content', id, { kind: saved?.kind, status: saved?.status });
  return c.json(saved, 201);
});

adminCommunityRoutes.put('/contents/:id', manager, async (c) => {
  const id = c.req.param('id');
  const before = await getAdminContent(c.env.DB, id);
  if (!before) throw notFound();
  const data = await parse(c, contentInputSchema);
  if (data.kind !== before.kind) throw badRequest('validation_error', { kind: 'invalid_choice' });
  await saveContent(c.env.DB, id, data);
  await writeAudit(c.env.DB, c.get('admin'), 'content.update', 'content', id, { status: { from: before.status, to: data.status } });
  return c.json(await getAdminContent(c.env.DB, id));
});

adminCommunityRoutes.get('/contents/:id/participants', manager, async (c) => c.json({ items: await listParticipants(c.env.DB, c.req.param('id')) }));

adminCommunityRoutes.patch('/contents/:id/participants/:member', manager, async (c) => {
  const { status } = await parse(c, attendanceSchema);
  const { id, member } = c.req.param();
  if ((await getAdminContent(c.env.DB, id))?.kind !== 'event' || !(await setAttendance(c.env.DB, id, member, status))) throw notFound();
  await writeAudit(c.env.DB, c.get('admin'), 'content.attendance', 'content', id, { memberId: member, status });
  return c.json({ items: await listParticipants(c.env.DB, id) });
});

// ——— Compte d'un membre ———

adminCommunityRoutes.get('/members/:id/account', async (c) => c.json(await getAccount(c.env.DB, c.req.param('id'))));

adminCommunityRoutes.patch('/members/:id/account', manager, async (c) => {
  const data = await parse(c, accountSchema);
  const id = c.req.param('id');
  if (!(await getMemberDetail(c.env.DB, id))) throw notFound();
  await updateAccount(c.env.DB, id, data);
  await writeAudit(c.env.DB, c.get('admin'), 'member.account', 'member', id, data);
  return c.json(await getAccount(c.env.DB, id));
});

/** Lien de connexion personnel, à partager par WhatsApp ; l'e-mail part aussi. */
adminCommunityRoutes.post('/members/:id/access-link', manager, async (c) => {
  const m = await getMemberDetail(c.env.DB, c.req.param('id'));
  if (!m) throw notFound();
  if (!(await canSignIn(c.env.DB, m.id))) throw new HttpError(409, 'account_closed', 'Account closed');
  const emailQueued = !(await recentlyQueued(c.env.DB, m.email, 'member_login', new Date(Date.now() - 10 * 60_000).toISOString()));
  // Deux liens distincts : utiliser celui de l'e-mail n'annule pas celui de WhatsApp.
  if (emailQueued) {
    const mail = enqueueStatement(c.env.DB, { type: 'member_login', to: m.email, memberId: m.id, refId: await createLoginLink(c.env.DB, m.id, LINK_MINUTES.admin), locale: m.locale });
    await mail.stmt.run();
    c.executionCtx.waitUntil(processOutbox(c.env, [mail.id]));
  }
  const url = await loginUrl(c.env, await createLoginLink(c.env.DB, m.id, LINK_MINUTES.admin), m.locale);
  await writeAudit(c.env.DB, c.get('admin'), 'member.access_link', 'member', m.id, { emailQueued });
  return c.json<AccessLinkResponse>({ url, emailQueued });
});

// ——— Réponse à un membre dans son espace ———

adminCommunityRoutes.post('/messages/:id/reply', manager, async (c) => {
  const { reply } = await parse(c, messageReplySchema);
  const id = c.req.param('id');
  const msg = await getMessage(c.env.DB, id);
  if (!msg) throw notFound();
  if (!msg.memberId) throw new HttpError(409, 'not_a_member', 'Not sent from the member space');
  const mail = enqueueStatement(c.env.DB, { type: 'message_reply', to: msg.email, memberId: msg.memberId, refId: id, locale: msg.locale });
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE contact_messages SET reply = ?2, replied_at = ?3, status = 'replied', updated_at = ?3 WHERE id = ?1").bind(id, reply, nowIso()),
    notifyStatement(c.env.DB, msg.memberId, 'message_reply'),
    mail.stmt,
  ]);
  c.executionCtx.waitUntil(processOutbox(c.env, [mail.id]));
  await writeAudit(c.env.DB, c.get('admin'), 'message.reply', 'contact_message', id);
  return c.json(await getMessage(c.env.DB, id));
});

// ——— Modération ———

adminCommunityRoutes.get('/community', manager, async (c) => c.json({ items: await listAdminPosts(c.env.DB, c.req.query('reported') === '1') }));
adminCommunityRoutes.patch('/community/:id', manager, async (c) => {
  const { status } = await parse(c, postStatusSchema);
  const id = c.req.param('id');
  if (!(await setPostStatus(c.env.DB, id, status))) throw notFound();
  await writeAudit(c.env.DB, c.get('admin'), 'community.moderate', 'community_post', id, { status });
  return c.json({ ok: true });
});

// ——— Représentants locaux ———

adminCommunityRoutes.get('/representatives', manager, async (c) => c.json(await listRepresentatives(c.env.DB)));
adminCommunityRoutes.put('/representatives/:member', manager, async (c) => {
  const data = await parse(c, representativeSchema);
  const id = c.req.param('member');
  const m = await getMemberDetail(c.env.DB, id);
  if (!m) throw notFound();
  if (data.status === 'active' && m.representationStatus !== 'approved') throw new HttpError(409, 'not_approved', 'Not approved');
  await saveRepresentative(c.env.DB, id, data);
  await writeAudit(c.env.DB, c.get('admin'), 'representative.update', 'member', id, { ...data });
  return c.json(await listRepresentatives(c.env.DB));
});
adminCommunityRoutes.post('/representative-reports/:id/reviewed', manager, async (c) => {
  const id = c.req.param('id');
  if (!(await markReportReviewed(c.env.DB, id))) throw notFound();
  await writeAudit(c.env.DB, c.get('admin'), 'representative.report', 'representative_report', id);
  return c.json(await listRepresentatives(c.env.DB));
});
