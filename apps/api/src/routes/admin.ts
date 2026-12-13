import { Hono } from 'hono';
import {
  contactStatusSchema,
  fieldErrors,
  memberFiltersSchema,
  memberUpdateSchema,
  testimonialInputSchema,
  testimonialUpdateSchema,
} from '@yodina/shared';
import type { AppBindings } from '../env';
import { badRequest, notFound } from '../lib/errors';
import { readJson, requireTrustedWrite } from '../middleware/security';
import { requireAdmin, requireAdminCsrfHeader, requireRole } from '../middleware/access';
import { toCsv } from '../services/csv';
import { exportMembers, computeStats, getMemberDetail, listMembers, updateMember } from '../repositories/members';
import { listAudit, writeAudit } from '../repositories/audit';
import { countUnread, getMessage, listMessages, updateMessageStatus } from '../repositories/contact';
import { createTestimonial, getTestimonial, listAll, updateTestimonial } from '../repositories/testimonials';

export const adminRoutes = new Hono<AppBindings>();

adminRoutes.use('*', requireAdmin, requireTrustedWrite, requireAdminCsrfHeader);

const EXPORT_LIMIT = 10_000;

function parseFilters(query: Record<string, string | undefined>) {
  const parsed = memberFiltersSchema.safeParse(query);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, query));
  return parsed.data;
}

adminRoutes.get('/me', (c) => {
  const a = c.get('admin');
  return c.json({ email: a.email, displayName: a.displayName, role: a.role });
});

adminRoutes.get('/stats', async (c) => c.json(await computeStats(c.env.DB, await countUnread(c.env.DB))));

adminRoutes.get('/members', async (c) => {
  const { page, pageSize, ...filters } = parseFilters(c.req.query());
  return c.json(await listMembers(c.env.DB, filters, page, pageSize));
});

// IMPORTANT : déclarée avant `/members/:id`.
adminRoutes.get('/members/export.csv', requireRole('manager'), async (c) => {
  const { page: _p, pageSize: _s, ...filters } = parseFilters(c.req.query());
  const rows = await exportMembers(c.env.DB, filters, EXPORT_LIMIT);
  await writeAudit(c.env.DB, c.get('admin'), 'members.export', 'members', null, { rows: rows.length, filters });
  
  const date = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="yodina-members-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});

adminRoutes.get('/members/:id', async (c) => {
  const member = await getMemberDetail(c.env.DB, c.req.param('id'));
  if (!member) throw notFound();
  await writeAudit(c.env.DB, c.get('admin'), 'member.view', 'member', member.id);
  return c.json(member);
});

adminRoutes.patch('/members/:id', requireRole('manager'), async (c) => {
  const input = await readJson(c);
  const parsed = memberUpdateSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  const id = c.req.param('id');
  const before = await getMemberDetail(c.env.DB, id);
  if (!before) throw notFound();
  await updateMember(c.env.DB, id, parsed.data);
  const after = (await getMemberDetail(c.env.DB, id))!;
  const changes: Record<string, unknown> = {};
  if (parsed.data.status !== undefined && parsed.data.status !== before.status) changes.status = { from: before.status, to: after.status };
  if (parsed.data.representationStatus !== undefined && parsed.data.representationStatus !== before.representationStatus) {
    changes.representationStatus = { from: before.representationStatus, to: after.representationStatus };
  }
  if (parsed.data.adminNote !== undefined) changes.adminNote = 'updated'; // le contenu de la note n'est pas copié dans l'audit
  await writeAudit(c.env.DB, c.get('admin'), 'member.update', 'member', id, changes);
  return c.json(after);
});

adminRoutes.get('/audit', requireRole('owner'), async (c) => {
  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(5, Number(c.req.query('pageSize') ?? 25) || 25));
  return c.json(await listAudit(c.env.DB, page, pageSize));
});

adminRoutes.get('/messages', async (c) => {
  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(5, Number(c.req.query('pageSize') ?? 25) || 25));
  return c.json(await listMessages(c.env.DB, page, pageSize));
});

adminRoutes.patch('/messages/:id', requireRole('manager'), async (c) => {
  const input = await readJson(c);
  const parsed = contactStatusSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  const id = c.req.param('id');
  if (!(await getMessage(c.env.DB, id))) throw notFound();
  const updated = await updateMessageStatus(c.env.DB, id, parsed.data.status);
  await writeAudit(c.env.DB, c.get('admin'), 'message.update', 'contact_message', id, { status: parsed.data.status });
  return c.json(updated);
});

adminRoutes.get('/testimonials', async (c) => c.json({ items: await listAll(c.env.DB) }));

adminRoutes.post('/testimonials', requireRole('manager'), async (c) => {
  const input = await readJson(c);
  const parsed = testimonialInputSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  if (parsed.data.status === 'published' && !parsed.data.publicationConsent) {
    throw badRequest('validation_error', { publicationConsent: 'must_accept' });
  }
  const t = await createTestimonial(c.env.DB, parsed.data);
  await writeAudit(c.env.DB, c.get('admin'), 'testimonial.create', 'testimonial', t.id, { status: t.status });
  return c.json(t, 201);
});

adminRoutes.patch('/testimonials/:id', requireRole('manager'), async (c) => {
  const input = await readJson(c);
  const parsed = testimonialUpdateSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  const id = c.req.param('id');
  const current = await getTestimonial(c.env.DB, id);
  if (!current) throw notFound();
  const merged = { ...current, ...parsed.data };
  if (merged.status === 'published' && !merged.publicationConsent) {
    throw badRequest('validation_error', { publicationConsent: 'must_accept' });
  }
  const t = await updateTestimonial(c.env.DB, id, merged);
  await writeAudit(c.env.DB, c.get('admin'), 'testimonial.update', 'testimonial', id, { status: merged.status });
  return c.json(t);
});
