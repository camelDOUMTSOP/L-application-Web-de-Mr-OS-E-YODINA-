import type { AuditLogEntry, Paginated } from '@yodina/shared';
import type { AdminContext } from '../env';
import { newId, nowIso } from '../lib/ids';

export type AuditAction =
  | 'member.view'
  | 'member.update'
  | 'member.export'
  | 'message.update'
  | 'testimonial.create'
  | 'testimonial.update'
  | 'finance.export'
  | 'offer.update'
  | 'payment.refund'
  | 'payment.link'
  | 'content.create'
  | 'content.update'
  | 'content.attendance'
  | 'member.account'
  | 'member.access_link'
  | 'message.reply'
  | 'community.moderate'
  | 'representative.update'
  | 'representative.report';

/** Écrit une entrée d'audit. `metadata` ne doit contenir aucune donnée personnelle superflue. */
export async function writeAudit(
  db: D1Database,
  admin: AdminContext,
  action: AuditAction,
  entityType: string,
  entityId: string | null,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO audit_logs (id, admin_user_id, actor_email, action, entity_type, entity_id, metadata, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)',
    )
    .bind(newId(), admin.id, admin.email, action, entityType, entityId, metadata ? JSON.stringify(metadata) : null, nowIso())
    .run();
}

interface Row {
  id: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: string | null;
  created_at: string;
}

export async function listAudit(db: D1Database, page: number, pageSize: number): Promise<Paginated<AuditLogEntry>> {
  const total = (await db.prepare('SELECT COUNT(*) AS n FROM audit_logs').first<{ n: number }>())?.n ?? 0;
  const { results } = await db
    .prepare('SELECT id, actor_email, action, entity_type, entity_id, metadata, created_at FROM audit_logs ORDER BY created_at DESC, id LIMIT ?1 OFFSET ?2')
    .bind(pageSize, (page - 1) * pageSize)
    .all<Row>();
  return {
    items: results.map((r) => ({
      id: r.id,
      actorEmail: r.actor_email,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      metadata: r.metadata ? (JSON.parse(r.metadata) as Record<string, unknown>) : null,
      createdAt: r.created_at,
    })),
    page,
    pageSize,
    total,
  };
}
