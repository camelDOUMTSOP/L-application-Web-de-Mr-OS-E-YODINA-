import type { Locale } from '@yodina/shared';
import type { Env } from '../env';
import { base64url, hmac, hmacVerify, toHex } from '../lib/crypto';
import { newId, nowIso } from '../lib/ids';
import { ensureProfile } from '../repositories/account';

const PURPOSE = 'member-login';
export const SESSION_DAYS = 30;
/** Lien demandé par le membre : court. Lien transmis par l'administration (WhatsApp) : plus long. */
export const LINK_MINUTES = { member: 30, admin: 72 * 60 } as const;

const ACTIVE = "m.deleted_at IS NULL AND m.status IN ('pending','approved')";
const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

export async function createLoginLink(db: D1Database, memberId: string, minutes: number): Promise<string> {
  const id = newId();
  await db.prepare('INSERT INTO member_login_links (id, member_id, expires_at, created_at) VALUES (?1,?2,?3,?4)').bind(id, memberId, later(minutes), nowIso()).run();
  return id;
}

export const isLinkUsable = async (db: D1Database, id: string): Promise<boolean> =>
  !!(await db.prepare('SELECT 1 AS x FROM member_login_links WHERE id = ?1 AND used_at IS NULL AND expires_at > ?2').bind(id, nowIso()).first());

/** Le jeton est après « # » : il n'apparaît ni dans les journaux ni dans l'en-tête Referer. */
export async function loginUrl(env: Env, linkId: string, locale: Locale): Promise<string> {
  const token = `${linkId}.${await hmac(env.APP_SECRET, PURPOSE, linkId)}`;
  return `${env.PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/member/login#t=${encodeURIComponent(token)}`;
}

export async function findLoginMember(db: D1Database, emailNormalized: string) {
  return db
    .prepare(`SELECT m.id, m.email, m.locale FROM members m LEFT JOIN profiles p ON p.member_id = m.id WHERE m.email_normalized = ?1 AND ${ACTIVE} AND COALESCE(p.account_status, 'active') <> 'suspended'`)
    .bind(emailNormalized)
    .first<{ id: string; email: string; locale: Locale }>();
}

export async function canSignIn(db: D1Database, memberId: string): Promise<boolean> {
  return !!(await db
    .prepare(`SELECT 1 AS x FROM members m LEFT JOIN profiles p ON p.member_id = m.id WHERE m.id = ?1 AND ${ACTIVE} AND COALESCE(p.account_status, 'active') <> 'suspended'`)
    .bind(memberId)
    .first());
}

const hash = async (token: string) => toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));

/** Échange un lien valable une seule fois contre une session. Null si le lien est faux, expiré ou déjà utilisé. */
export async function openSession(env: Env, token: string): Promise<string | null> {
  const i = token.lastIndexOf('.');
  const id = token.slice(0, Math.max(i, 0));
  if (!id || !(await hmacVerify(env.APP_SECRET, PURPOSE, id, token.slice(i + 1)))) return null;
  const now = nowIso();
  // Une seule requête : deux ouvertures simultanées ne peuvent pas réussir toutes les deux.
  const link = await env.DB.prepare('UPDATE member_login_links SET used_at = ?2 WHERE id = ?1 AND used_at IS NULL AND expires_at > ?2 RETURNING member_id').bind(id, now).first<{ member_id: string }>();
  if (!link || !(await canSignIn(env.DB, link.member_id))) return null;
  await ensureProfile(env.DB, link.member_id);
  const session = base64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO member_sessions (token_hash, member_id, expires_at, created_at) VALUES (?1,?2,?3,?4)').bind(await hash(session), link.member_id, later(SESSION_DAYS * 24 * 60), now),
    env.DB.prepare("UPDATE profiles SET last_login_at = ?2, account_status = 'active' WHERE member_id = ?1 AND account_status <> 'suspended'").bind(link.member_id, now),
  ]);
  return session;
}

/** Le statut du membre est relu à chaque requête : un compte refusé ou suspendu perd l'accès aussitôt. */
export async function sessionMember(db: D1Database, session: string): Promise<{ id: string; approved: boolean } | null> {
  const r = await db
    .prepare(
      `SELECT m.id, m.status FROM member_sessions s JOIN members m ON m.id = s.member_id JOIN profiles p ON p.member_id = m.id
       WHERE s.token_hash = ?1 AND s.expires_at > ?2 AND ${ACTIVE} AND p.account_status <> 'suspended'`,
    )
    .bind(await hash(session), nowIso())
    .first<{ id: string; status: string }>();
  return r ? { id: r.id, approved: r.status === 'approved' } : null;
}

export async function closeSession(db: D1Database, session: string): Promise<void> {
  await db.prepare('DELETE FROM member_sessions WHERE token_hash = ?1').bind(await hash(session)).run();
}
export const closeAllSessions = (db: D1Database, memberId: string) => db.prepare('DELETE FROM member_sessions WHERE member_id = ?1').bind(memberId).run();

export async function purgeExpired(db: D1Database): Promise<void> {
  const now = nowIso();
  await db.batch([
    db.prepare('DELETE FROM member_sessions WHERE expires_at <= ?1').bind(now),
    db.prepare('DELETE FROM member_login_links WHERE expires_at <= ?1').bind(new Date(Date.now() - 7 * 86_400_000).toISOString()),
  ]);
}
