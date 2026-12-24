import type { Env } from '../env';
import { hmac, hmacVerify } from '../lib/crypto';
import { log } from '../lib/logger';
import { getReceipt } from '../repositories/finance';
import { getMemberForEmail } from '../repositories/members';
import { getMessage } from '../repositories/contact';
import { loadDue, markFailed, markSent, type OutboxRow } from '../repositories/outbox';
import {
  renderConfirmation,
  renderContactNotification,
  renderDuplicate,
  renderMemberLogin,
  renderMessageReply,
  renderMarketingOptin,
  renderPaymentLink,
  renderPaymentReceipt,
  type RenderedEmail,
} from '../emails/templates';
import { isLinkUsable, loginUrl } from './memberSession';
import { paymentLink } from './representativePayment';

// ---------- Jetons marketing (HMAC, sans stockage) ----------

export async function makeMarketingToken(env: Env, memberId: string): Promise<string> {
  return `${memberId}.${await hmac(env.APP_SECRET, 'marketing', memberId)}`;
}

/** Retourne l'identifiant du membre si le jeton est authentique. */
export async function verifyMarketingToken(env: Env, token: string): Promise<string | null> {
  const i = token.lastIndexOf('.');
  if (i < 1) return null;
  const id = token.slice(0, i);
  const sig = token.slice(i + 1);
  return (await hmacVerify(env.APP_SECRET, 'marketing', id, sig)) ? id : null;
}

// ---------- Rendu ----------

async function render(env: Env, row: OutboxRow): Promise<RenderedEmail | null> {
  const locale = row.locale;
  switch (row.type) {
    case 'registration_confirmation': {
      const m = row.member_id ? await getMemberForEmail(env.DB, row.member_id) : null;
      return m ? renderConfirmation(locale, { fullName: m.full_name, memberCode: m.member_code, programs: m.programs }) : null;
    }
    case 'registration_duplicate': {
      const m = row.member_id ? await getMemberForEmail(env.DB, row.member_id) : null;
      return m ? renderDuplicate(locale, { fullName: m.full_name, memberCode: m.member_code }) : null;
    }
    case 'marketing_optin': {
      if (!row.member_id) return null;
      const token = encodeURIComponent(await makeMarketingToken(env, row.member_id));
      const base = `${env.PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/marketing/confirm?token=${token}`;
      return renderMarketingOptin(locale, base, `${base}&action=unsubscribe`);
    }
    case 'payment_link': {
      const m = row.member_id ? await getMemberForEmail(env.DB, row.member_id) : null;
      return m ? renderPaymentLink(locale, { fullName: m.full_name, url: await paymentLink(env, m.id, locale) }) : null;
    }
    case 'payment_receipt': {
      const m = row.member_id ? await getMemberForEmail(env.DB, row.member_id) : null;
      const r = row.ref_id ? await getReceipt(env.DB, row.ref_id) : null;
      return m && r ? renderPaymentReceipt(locale, { fullName: m.full_name, memberCode: m.member_code, url: await paymentLink(env, m.id, locale), ...r }) : null;
    }
    case 'member_login': {
      const m = row.member_id ? await getMemberForEmail(env.DB, row.member_id) : null;
      // Envoi retardé : un lien expiré ou déjà utilisé n'est plus envoyé.
      return m && row.ref_id && (await isLinkUsable(env.DB, row.ref_id)) ? renderMemberLogin(locale, { fullName: m.full_name, url: await loginUrl(env, row.ref_id, locale) }) : null;
    }
    case 'message_reply': {
      const msg = row.ref_id ? await getMessage(env.DB, row.ref_id) : null;
      return msg?.reply ? renderMessageReply(locale, { name: msg.name, subject: msg.subject, reply: msg.reply }) : null;
    }
    case 'contact_notification': {
      const msg = row.ref_id ? await getMessage(env.DB, row.ref_id) : null;
      return msg ? renderContactNotification(locale, msg) : null;
    }
  }
}

// ---------- Envoi (Resend) ----------

async function sendViaResend(env: Env, row: OutboxRow, mail: RenderedEmail): Promise<void> {
  if (!env.RESEND_API_KEY) throw new Error('no_api_key');
  const body: Record<string, unknown> = {
    from: env.EMAIL_FROM,
    to: [row.to_email],
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  };
  if (row.type === 'contact_notification') {
    const msg = row.ref_id ? await getMessage(env.DB, row.ref_id) : null;
    if (msg) body.reply_to = msg.email;
  } else if (env.EMAIL_REPLY_TO) {
    body.reply_to = env.EMAIL_REPLY_TO;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': row.id,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`resend_${res.status}`);
}

/** Envoie les emails en attente (ceux indiqués, ou tous ceux dont l'échéance est atteinte). */
export async function processOutbox(env: Env, ids: string[] | null = null): Promise<{ sent: number; failed: number }> {
  const rows = await loadDue(env.DB, ids);
  let sent = 0;
  let failed = 0;
  for (const row of rows) {
    try {
      const mail = await render(env, row);
      if (!mail) {
        await markFailed(env.DB, { ...row, attempts: 99 }, 'nothing_to_render');
        failed++;
        continue;
      }
      await sendViaResend(env, row, mail);
      await markSent(env.DB, row.id);
      sent++;
    } catch (e) {
      failed++;
      const msg = e instanceof Error ? e.message : 'send_error';
      log.warn('email_failed', { type: row.type, reason: msg });
      await markFailed(env.DB, row, msg);
    }
  }
  return { sent, failed };
}
