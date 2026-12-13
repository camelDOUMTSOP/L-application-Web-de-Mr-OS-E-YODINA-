import type { AdminRole } from '@yodina/shared';
import type { AdminContext } from '../env';
import { nowIso } from '../lib/ids';

interface Row {
  id: string;
  email: string;
  display_name: string | null;
  role: AdminRole;
}

export async function findActiveAdminByEmail(db: D1Database, email: string): Promise<AdminContext | null> {
  const row = await db
    .prepare('SELECT id, email, display_name, role FROM admin_users WHERE email = ?1 AND is_active = 1')
    .bind(email.toLowerCase())
    .first<Row>();
  return row ? { id: row.id, email: row.email, displayName: row.display_name, role: row.role } : null;
}

export async function touchLastLogin(db: D1Database, id: string): Promise<void> {
  await db.prepare('UPDATE admin_users SET last_login_at = ?1 WHERE id = ?2').bind(nowIso(), id).run();
}
