import type { Locale } from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';

export type OutboxType = 'registration_confirmation' | 'registration_duplicate' | 'marketing_optin' | 'contact_notification' | 'payment_link' | 'payment_receipt' | 'member_login' | 'message_reply';

export interface OutboxRow {
  id: string;
  type: OutboxType;
  to_email: string;
  member_id: string | null;
  ref_id: string | null;
  locale: Locale;
  attempts: number;
}

export function enqueueStatement(
  db: D1Database,
  e: { id?: string; type: OutboxType; to: string; memberId?: string; refId?: string; locale: Locale },
): { id: string; stmt: D1PreparedStatement } {
  const id = e.id ?? newId(); // identifiant fixe = e-mail envoyé une seule fois
  const now = nowIso();
  const stmt = db
    .prepare(
      'INSERT OR IGNORE INTO email_outbox (id, type, to_email, member_id, ref_id, locale, status, attempts, next_attempt_at, created_at) VALUES (?1,?2,?3,?4,?5,?6,\'pending\',0,?7,?7)',
    )
    .bind(id, e.type, e.to, e.memberId ?? null, e.refId ?? null, e.locale, now);
  return { id, stmt };
}

export async function recentlyQueued(db: D1Database, to: string, type: OutboxType, sinceIso: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT 1 AS x FROM email_outbox WHERE to_email = ?1 AND type = ?2 AND created_at >= ?3 LIMIT 1')
    .bind(to, type, sinceIso)
    .first();
  return !!row;
}

const MAX_ATTEMPTS = 6;

export async function loadDue(db: D1Database, ids: string[] | null, limit = 20): Promise<OutboxRow[]> {
  const now = nowIso();
  if (ids && ids.length > 0) {
    const marks = ids.map((_, i) => `?${i + 2}`).join(',');
    const { results } = await db
      .prepare(`SELECT id, type, to_email, member_id, ref_id, locale, attempts FROM email_outbox WHERE status <> 'sent' AND attempts < ?1 AND id IN (${marks})`)
      .bind(MAX_ATTEMPTS, ...ids)
      .all<OutboxRow>();
    return results;
  }
  const { results } = await db
    .prepare(
      `SELECT id, type, to_email, member_id, ref_id, locale, attempts FROM email_outbox WHERE status <> 'sent' AND attempts < ?1 AND next_attempt_at <= ?2 ORDER BY next_attempt_at LIMIT ?3`,
    )
    .bind(MAX_ATTEMPTS, now, limit)
    .all<OutboxRow>();
  return results;
}

export async function markSent(db: D1Database, id: string): Promise<void> {
  await db.prepare("UPDATE email_outbox SET status='sent', sent_at=?1, last_error=NULL WHERE id=?2").bind(nowIso(), id).run();
}

export async function markFailed(db: D1Database, row: OutboxRow, error: string): Promise<void> {
  const attempts = row.attempts + 1;
  const delayMin = Math.min(2 ** attempts, 120);
  const next = new Date(Date.now() + delayMin * 60_000).toISOString();
  await db
    .prepare("UPDATE email_outbox SET status='failed', attempts=?1, next_attempt_at=?2, last_error=?3 WHERE id=?4")
    .bind(attempts, next, error.slice(0, 200), row.id)
    .run();
}
