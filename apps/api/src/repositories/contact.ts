import type { AdminContactMessage, ContactData, ContactStatus, Paginated } from '@yodina/shared';
import { nowIso } from '../lib/ids';

interface Row {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  locale: 'fr' | 'en';
  status: ContactStatus;
  created_at: string;
  member_id: string | null;
  reply: string | null;
}

const toDto = (r: Row): AdminContactMessage => ({
  id: r.id,
  name: r.name,
  email: r.email,
  subject: r.subject,
  message: r.message,
  locale: r.locale,
  status: r.status,
  createdAt: r.created_at,
  memberId: r.member_id,
  reply: r.reply,
});

export function insertMessageStatement(db: D1Database, id: string, d: Omit<ContactData, 'turnstileToken'>): D1PreparedStatement {
  const now = nowIso();
  return db
    .prepare('INSERT INTO contact_messages (id, name, email, subject, message, locale, status, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?6,\'new\',?7,?7)')
    .bind(id, d.name, d.email, d.subject, d.message, d.locale, now);
}

export async function getMessage(db: D1Database, id: string): Promise<AdminContactMessage | null> {
  const r = await db.prepare('SELECT * FROM contact_messages WHERE id = ?1').bind(id).first<Row>();
  return r ? toDto(r) : null;
}

export async function listMessages(db: D1Database, page: number, pageSize: number): Promise<Paginated<AdminContactMessage>> {
  const total = (await db.prepare('SELECT COUNT(*) AS n FROM contact_messages').first<{ n: number }>())?.n ?? 0;
  const { results } = await db
    .prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id LIMIT ?1 OFFSET ?2')
    .bind(pageSize, (page - 1) * pageSize)
    .all<Row>();
  return { items: results.map(toDto), page, pageSize, total };
}

export async function updateMessageStatus(db: D1Database, id: string, status: ContactStatus): Promise<AdminContactMessage | null> {
  await db.prepare('UPDATE contact_messages SET status = ?1, updated_at = ?2 WHERE id = ?3').bind(status, nowIso(), id).run();
  return getMessage(db, id);
}

export async function countUnread(db: D1Database): Promise<number> {
  return (await db.prepare("SELECT COUNT(*) AS n FROM contact_messages WHERE status = 'new'").first<{ n: number }>())?.n ?? 0;
}
