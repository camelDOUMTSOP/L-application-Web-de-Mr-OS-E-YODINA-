import { Hono } from 'hono';
import {
  PAID_OFFERS,
  contactStatusSchema,
  fieldErrors,
  financeFiltersSchema,
  memberFiltersSchema,
  memberUpdateSchema,
  offerUpdateSchema,
  refundSchema,
  testimonialInputSchema,
  testimonialUpdateSchema,
  type AdminMemberDetail,
  type FinanceSummary,
  type PaymentLinkResponse,
} from '@yodina/shared';
import type { AppBindings, Env } from '../env';
import { HttpError, badRequest, notFound } from '../lib/errors';
import { readJson, requireTrustedWrite } from '../middleware/security';
import { adminCommunityRoutes } from './adminCommunity';
import { notifyStatement } from '../repositories/community';
import { requireAdmin, requireAdminCsrfHeader, requireRole } from '../middleware/access';
import { isProviderReady } from '../services/sasPayClient';
import { isPaymentOpen, paymentLink } from '../services/representativePayment';
import { processOutbox } from '../services/email';
import { enqueueStatement, recentlyQueued } from '../repositories/outbox';
import { financeCsv, toCsv } from '../services/csv';
import { exportMembers, computeStats, getMemberDetail, listMembers, updateMember } from '../repositories/members';
import { listAudit, writeAudit } from '../repositories/audit';
import { countUnread, getMessage, listMessages, updateMessageStatus } from '../repositories/contact';
import {
  countNotificationsToCheck,
  financeCounts,
  financeTotals,
  getOffer,
  getSuccessfulPayment,
  insertRefund,
  listOffers,
  listRepresentativePayments,
  listTransactions,
  pageTransactions,
  updateOffer,
} from '../repositories/finance';
import { createTestimonial, getTestimonial, listAll, updateTestimonial } from '../repositories/testimonials';

export const adminRoutes = new Hono<AppBindings>();

adminRoutes.use('*', requireAdmin, requireTrustedWrite, requireAdminCsrfHeader);
adminRoutes.route('/', adminCommunityRoutes);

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
  await writeAudit(c.env.DB, c.get('admin'), 'member.export', 'members', null, { rows: rows.length, filters });
  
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
  if (changes.status && after.status === 'approved') await notifyStatement(c.env.DB, id, 'member_approved').run();
  // Candidat accepté : son lien de paiement part aussitôt, si YODINA a ouvert le paiement.
  if (changes.representationStatus && after.representationStatus === 'approved' && (await isPaymentOpen(c.env))) {
    await sendPaymentLink(c.env, after, c.executionCtx);
  }
  return c.json(after);
});

/** Envoie le lien personnel par e-mail et le renvoie à l'administration (partage par WhatsApp). */
async function sendPaymentLink(env: Env, m: AdminMemberDetail, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<PaymentLinkResponse> {
  const recent = await recentlyQueued(env.DB, m.email, 'payment_link', new Date(Date.now() - 10 * 60_000).toISOString());
  if (!recent) {
    const mail = enqueueStatement(env.DB, { type: 'payment_link', to: m.email, memberId: m.id, locale: m.locale });
    await mail.stmt.run();
    ctx.waitUntil(processOutbox(env, [mail.id]));
  }
  return { url: await paymentLink(env, m.id, m.locale), emailQueued: !recent };
}

adminRoutes.post('/members/:id/payment-link', requireRole('manager'), async (c) => {
  const member = await getMemberDetail(c.env.DB, c.req.param('id'));
  if (!member) throw notFound();
  if (member.representationStatus !== 'approved') throw new HttpError(409, 'not_approved', 'Not approved');
  if (!(await isPaymentOpen(c.env))) throw new HttpError(409, 'payment_closed', 'Payment closed');
  const res = await sendPaymentLink(c.env, member, c.executionCtx);
  await writeAudit(c.env.DB, c.get('admin'), 'payment.link', 'member', member.id, { emailQueued: res.emailQueued });
  return c.json(res);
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

// ——— Finances (cahier §7.5 et §9.3) : consultation = gestionnaire ; prix, activation et remboursements = propriétaire ———

function parseFinance(query: Record<string, string | undefined>) {
  const parsed = financeFiltersSchema.safeParse(query);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, query));
  return parsed.data;
}

adminRoutes.get('/finance', requireRole('manager'), async (c) => {
  const db = c.env.DB;
  const [offers, totals, counts, notificationsToCheck, representatives] = await Promise.all([
    listOffers(db),
    financeTotals(db),
    financeCounts(db),
    countNotificationsToCheck(db),
    listRepresentativePayments(db),
  ]);
  return c.json<FinanceSummary>({ offers, providerReady: isProviderReady(c.env), totals, counts, notificationsToCheck, representatives });
});

adminRoutes.get('/finance/transactions', requireRole('manager'), async (c) => {
  const { page, pageSize, ...filters } = parseFinance(c.req.query());
  return c.json(await pageTransactions(c.env.DB, filters, page, pageSize));
});

adminRoutes.get('/finance/export.csv', requireRole('manager'), async (c) => {
  const { page: _p, pageSize: _s, ...filters } = parseFinance(c.req.query());
  const rows = await listTransactions(c.env.DB, filters, EXPORT_LIMIT, 0);
  await writeAudit(c.env.DB, c.get('admin'), 'finance.export', 'payments', null, { rows: rows.length, filters });
  return new Response(financeCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="yodina-finances-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});

adminRoutes.patch('/finance/offers/:code', requireRole('owner'), async (c) => {
  const code = PAID_OFFERS.find((o) => o === c.req.param('code'));
  if (!code) throw notFound();
  const input = await readJson(c);
  const parsed = offerUpdateSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  // Le paiement ne s'ouvre jamais sans pouvoir vérifier les paiements auprès de SasPay.
  if (parsed.data.enabled && !isProviderReady(c.env)) throw new HttpError(409, 'provider_not_ready', 'Payment provider not configured');
  const before = await getOffer(c.env.DB, code);
  if (!before) throw notFound();
  await updateOffer(c.env.DB, code, parsed.data);
  await writeAudit(c.env.DB, c.get('admin'), 'offer.update', 'offer', code, {
    from: { amountMinor: before.amountMinor, currency: before.currency, enabled: before.enabled },
    to: parsed.data,
  });
  return c.json(await getOffer(c.env.DB, code));
});

adminRoutes.post('/finance/payments/:id/refund', requireRole('owner'), async (c) => {
  const input = await readJson(c);
  const parsed = refundSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  const payment = await getSuccessfulPayment(c.env.DB, c.req.param('id'));
  if (!payment) throw notFound();
  if (parsed.data.amountMinor > payment.charged_minor) throw badRequest('validation_error', { amountMinor: 'too_long' });
  const admin = c.get('admin');
  if (!(await insertRefund(c.env.DB, payment.id, parsed.data.amountMinor, parsed.data.reason, admin.id))) {
    throw new HttpError(409, 'already_refunded', 'Payment already refunded');
  }
  await writeAudit(c.env.DB, admin, 'payment.refund', 'payment', payment.id, { amountMinor: parsed.data.amountMinor, currency: payment.currency });
  return c.json({ ok: true }, 201);
});
