import { Hono, type Context } from 'hono';
import {
  LOCALES,
  contactSchema,
  fieldErrors,
  checkoutSchema,
  marketingTokenSchema,
  paymentTokenSchema,
  registrationSchema,
  type Locale,
  type PublicOffer,
} from '@yodina/shared';
import type { AppBindings } from '../env';
import { HttpError, badRequest } from '../lib/errors';
import { newId } from '../lib/ids';
import { rateLimit, readJson, requireTrustedWrite } from '../middleware/security';
import { verifyTurnstile } from '../middleware/turnstile';
import { enqueueStatement } from '../repositories/outbox';
import { insertMessageStatement } from '../repositories/contact';
import { getOffer } from '../repositories/finance';
import { listPublished } from '../repositories/testimonials';
import { setMarketingConfirmed, setMarketingUnsubscribed } from '../repositories/members';
import { registerMember } from '../services/registration';
import { processOutbox, verifyMarketingToken } from '../services/email';
import { handleSasPayNotification } from '../services/sasPayPayments';
import { isPaymentOpen, paymentPageState, startCheckout } from '../services/representativePayment';

export const publicRoutes = new Hono<AppBindings>();

publicRoutes.get('/health', (c) => c.json({ ok: true }));

publicRoutes.get('/testimonials', async (c) => {
  const raw = c.req.query('locale');
  const locale = LOCALES.includes(raw as Locale) ? (raw as Locale) : undefined;
  const items = await listPublished(c.env.DB, locale);
  c.header('Cache-Control', 'public, max-age=300');
  return c.json({ items });
});

/** Prix affiché sur la page « Devenir représentant ». */
publicRoutes.get('/offers/representative', async (c) => {
  const offer = await getOffer(c.env.DB, 'representative');
  c.header('Cache-Control', 'public, max-age=60');
  return c.json<PublicOffer>({
    amountMinor: offer?.amountMinor ?? null,
    currency: offer?.currency ?? null,
    open: await isPaymentOpen(c.env),
  });
});

/** Page personnelle du candidat accepté. Le jeton est dans le corps, jamais dans l'adresse. */
publicRoutes.post('/representative/payment', rateLimit('payment'), requireTrustedWrite, async (c) => {
  const parsed = paymentTokenSchema.safeParse(await readJson(c));
  if (!parsed.success) throw badRequest('invalid_token');
  const state = await paymentPageState(c.env, parsed.data.token);
  c.executionCtx.waitUntil(processOutbox(c.env)); // reçu éventuel
  return c.json(state);
});

publicRoutes.post('/representative/checkout', rateLimit('checkout'), requireTrustedWrite, async (c) => {
  const input = await readJson(c);
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  return c.json(await startCheckout(c.env, parsed.data.token, parsed.data.locale));
});

publicRoutes.post('/registrations', rateLimit('register'), requireTrustedWrite, async (c) => {
  const input = await readJson(c);
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  await verifyTurnstile(c.env, parsed.data.turnstileToken, c.req.header('CF-Connecting-IP'));

  const { response, outboxIds } = await registerMember(c.env, parsed.data);
  if (outboxIds.length > 0) c.executionCtx.waitUntil(processOutbox(c.env, outboxIds));
  return c.json(response, response.outcome === 'created' ? 201 : 200);
});

/**
 * Notifications SasPay. Authentifiées par signature, pas par session. Codes de retour :
 * 200 traité ou déjà traité · 403 signature ou horodatage invalides · 503 à rejouer (configuration ou revérification indisponible).
 */
publicRoutes.post('/webhooks/saspay', async (c) => {
  const rawBody = await c.req.text();
  const outcome = await handleSasPayNotification(
    c.env,
    rawBody,
    { signature: c.req.header('X-Webhook-Signature') ?? null, timestamp: c.req.header('X-Webhook-Timestamp') ?? null },
    Math.floor(Date.now() / 1000),
  );
  if (outcome.kind === 'rejected') {
    if (outcome.reason === 'not_configured') return c.json({ ok: false }, 503);
    return c.json({ ok: false }, 403);
  }
  if (outcome.kind === 'verified') c.executionCtx.waitUntil(processOutbox(c.env));
  if (outcome.kind === 'verification_pending') return c.json({ ok: false }, 503);
  return c.json({ ok: true });
});

publicRoutes.post('/contact', rateLimit('contact'), requireTrustedWrite, async (c) => {
  const input = await readJson(c);
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) throw badRequest('validation_error', fieldErrors(parsed.error, input));
  await verifyTurnstile(c.env, parsed.data.turnstileToken, c.req.header('CF-Connecting-IP'));

  const id = newId();
  const stmts = [insertMessageStatement(c.env.DB, id, parsed.data)];
  const outboxIds: string[] = [];
  if (c.env.CONTACT_NOTIFY_EMAIL) {
    const e = enqueueStatement(c.env.DB, { type: 'contact_notification', to: c.env.CONTACT_NOTIFY_EMAIL, refId: id, locale: parsed.data.locale });
    stmts.push(e.stmt);
    outboxIds.push(e.id);
  }
  await c.env.DB.batch(stmts);
  if (outboxIds.length > 0) c.executionCtx.waitUntil(processOutbox(c.env, outboxIds));
  return c.json({ ok: true }, 201);
});

async function marketingAction(
  c: Context<AppBindings>,
  apply: (db: D1Database, id: string) => Promise<boolean>,
) {
  const input = await readJson(c);
  const parsed = marketingTokenSchema.safeParse(input);
  if (!parsed.success) throw badRequest('invalid_token');
  const memberId = await verifyMarketingToken(c.env, parsed.data.token);
  if (!memberId) throw new HttpError(400, 'invalid_token', 'Invalid token');
  await apply(c.env.DB, memberId);
  return c.json({ ok: true });
}

publicRoutes.post('/marketing/confirm', rateLimit('marketing'), requireTrustedWrite, (c) =>
  marketingAction(c, setMarketingConfirmed),
);
publicRoutes.post('/marketing/unsubscribe', rateLimit('marketing'), requireTrustedWrite, (c) =>
  marketingAction(c, setMarketingUnsubscribed),
);
