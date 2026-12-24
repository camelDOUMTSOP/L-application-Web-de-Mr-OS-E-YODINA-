import type { AdminPost, CommunityPost, DirectoryEntry, PostStatus, Profession } from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';

/** Représentant en exercice : accepté, territoire actif, mandat en cours. À joindre sur `m`. */
export const REP_JOIN = `LEFT JOIN representatives rep ON rep.member_id = m.id AND rep.status = 'active' AND m.representation_status = 'approved'
  AND date('now') BETWEEN rep.starts_on AND rep.ends_on`;

interface PostRow {
  id: string; member_id: string; parent_id: string | null; body: string; status: PostStatus; created_at: string;
  display_name: string | null; country: string; is_rep: number;
}
const SELECT = `SELECT p.id, p.member_id, p.parent_id, p.body, p.status, p.created_at, pr.display_name, m.country, (rep.member_id IS NOT NULL) AS is_rep
  FROM community_posts p JOIN members m ON m.id = p.member_id JOIN profiles pr ON pr.member_id = m.id ${REP_JOIN}
  WHERE p.status = 'visible' AND m.deleted_at IS NULL AND m.status = 'approved' AND pr.account_status <> 'suspended'`;

/** Seuls le nom choisi et le pays de l'auteur sortent de la base. */
const toPost = (r: PostRow, viewer: string, replies: CommunityPost[] = []): CommunityPost => ({
  id: r.id, author: r.display_name ?? '', country: r.country, isRepresentative: r.is_rep === 1, mine: r.member_id === viewer, body: r.body, createdAt: r.created_at, replies,
});

export async function listThreads(db: D1Database, viewer: string, before: string | null, limit: number): Promise<CommunityPost[]> {
  const { results: threads } = await db
    .prepare(`${SELECT} AND p.parent_id IS NULL AND p.created_at < ?1 ORDER BY p.created_at DESC LIMIT ?2`)
    .bind(before ?? '9999', limit)
    .all<PostRow>();
  if (threads.length === 0) return [];
  const { results: replies } = await db
    .prepare(`${SELECT} AND p.parent_id IN (${threads.map((_, i) => `?${i + 1}`).join(',')}) ORDER BY p.created_at LIMIT 1000`)
    .bind(...threads.map((t) => t.id))
    .all<PostRow>();
  return threads.map((t) => toPost(t, viewer, replies.filter((r) => r.parent_id === t.id).map((r) => toPost(r, viewer))));
}

/** Publie un message. Une réponse prévient l'auteur du sujet. Renvoie faux si le sujet n'existe plus. */
export async function createPost(db: D1Database, memberId: string, body: string, parentId: string | null): Promise<boolean> {
  const now = nowIso();
  const id = newId();
  const stmts: D1PreparedStatement[] = [];
  if (parentId) {
    const parent = await db.prepare("SELECT member_id FROM community_posts WHERE id = ?1 AND parent_id IS NULL AND status = 'visible'").bind(parentId).first<{ member_id: string }>();
    if (!parent) return false;
    if (parent.member_id !== memberId) stmts.push(notifyStatement(db, parent.member_id, 'post_reply'));
  }
  stmts.unshift(db.prepare("INSERT INTO community_posts (id, member_id, parent_id, body, status, created_at, updated_at) VALUES (?1,?2,?3,?4,'visible',?5,?5)").bind(id, memberId, parentId, body, now));
  await db.batch(stmts);
  return true;
}

export async function countRecentPosts(db: D1Database, memberId: string, sinceIso: string): Promise<number> {
  return (await db.prepare('SELECT COUNT(*) AS n FROM community_posts WHERE member_id = ?1 AND created_at >= ?2').bind(memberId, sinceIso).first<{ n: number }>())?.n ?? 0;
}

/** L'auteur efface son message : le texte est supprimé pour de bon. */
export async function deleteOwnPost(db: D1Database, memberId: string, id: string): Promise<boolean> {
  const r = await db.prepare("UPDATE community_posts SET status = 'deleted', body = '', updated_at = ?3 WHERE id = ?1 AND member_id = ?2 AND status <> 'deleted'").bind(id, memberId, nowIso()).run();
  return (r.meta.changes ?? 0) > 0;
}

export async function reportPost(db: D1Database, memberId: string, id: string): Promise<boolean> {
  const post = await db.prepare("SELECT 1 AS x FROM community_posts WHERE id = ?1 AND status = 'visible' AND member_id <> ?2").bind(id, memberId).first();
  if (!post) return false;
  await db.prepare('INSERT OR IGNORE INTO community_reports (post_id, member_id, created_at) VALUES (?1,?2,?3)').bind(id, memberId, nowIso()).run();
  return true;
}

/** Annuaire : uniquement les membres approuvés qui ont choisi d'y figurer. */
export async function listDirectory(db: D1Database): Promise<DirectoryEntry[]> {
  const { results } = await db
    .prepare(
      `SELECT pr.display_name, m.country, m.city, m.profession, pr.bio, CASE WHEN pr.share_whatsapp = 1 THEN m.whatsapp_e164 END AS whatsapp, (rep.member_id IS NOT NULL) AS is_rep
       FROM members m JOIN profiles pr ON pr.member_id = m.id ${REP_JOIN}
       WHERE m.deleted_at IS NULL AND m.status = 'approved' AND pr.account_status <> 'suspended' AND pr.community_blocked = 0
         AND pr.directory_visible = 1 AND pr.display_name IS NOT NULL
       ORDER BY is_rep DESC, pr.display_name COLLATE NOCASE LIMIT 1000`,
    )
    .all<{ display_name: string; country: string; city: string; profession: Profession; bio: string | null; whatsapp: string | null; is_rep: number }>();
  return results.map((r) => ({ displayName: r.display_name, country: r.country, city: r.city, profession: r.profession, bio: r.bio, whatsapp: r.whatsapp, isRepresentative: r.is_rep === 1 }));
}

export const notifyStatement = (db: D1Database, memberId: string, kind: string): D1PreparedStatement =>
  db.prepare('INSERT INTO notifications (id, member_id, kind, content_id, created_at) VALUES (?1,?2,?3,NULL,?4)').bind(newId(), memberId, kind, nowIso());

// ——— Modération ———

export async function listAdminPosts(db: D1Database, reportedOnly: boolean): Promise<AdminPost[]> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.member_id, m.full_name, pr.display_name, p.body, p.parent_id, p.status, p.created_at, pr.community_blocked,
        (SELECT COUNT(*) FROM community_reports r WHERE r.post_id = p.id) AS reports
       FROM community_posts p JOIN members m ON m.id = p.member_id JOIN profiles pr ON pr.member_id = m.id
       WHERE p.status <> 'deleted' AND (?1 = 0 OR (p.status = 'visible' AND EXISTS (SELECT 1 FROM community_reports r WHERE r.post_id = p.id)))
       ORDER BY p.created_at DESC LIMIT 200`,
    )
    .bind(reportedOnly ? 1 : 0)
    .all<{ id: string; member_id: string; full_name: string; display_name: string | null; body: string; parent_id: string | null; status: PostStatus; created_at: string; community_blocked: number; reports: number }>();
  return results.map((r) => ({
    id: r.id, memberId: r.member_id, fullName: r.full_name, displayName: r.display_name, body: r.body, isReply: r.parent_id !== null, status: r.status,
    reports: r.reports, communityBlocked: r.community_blocked === 1, createdAt: r.created_at,
  }));
}

/** Rétablir un message efface les signalements déjà examinés. */
export async function setPostStatus(db: D1Database, id: string, status: 'visible' | 'hidden'): Promise<boolean> {
  const r = await db.prepare("UPDATE community_posts SET status = ?2, updated_at = ?3 WHERE id = ?1 AND status <> 'deleted'").bind(id, status, nowIso()).run();
  if ((r.meta.changes ?? 0) === 0) return false;
  if (status === 'visible') await db.prepare('DELETE FROM community_reports WHERE post_id = ?1').bind(id).run();
  return true;
}
