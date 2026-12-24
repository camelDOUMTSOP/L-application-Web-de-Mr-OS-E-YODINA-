import type { AdminAccount, MemberMe, MemberMessage, MemberNotification, MemberPayment, MemberProfileData, MemberStatus, NotificationKind, Profession, Program, RepresentationStatus, WeeklyAvailability } from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';
import { REP_JOIN } from './community';

export async function ensureProfile(db: D1Database, memberId: string): Promise<void> {
  const now = nowIso();
  await db.prepare("INSERT OR IGNORE INTO profiles (id, member_id, account_role, account_status, created_at, updated_at) VALUES (?1,?2,'member','active',?3,?3)").bind(newId(), memberId, now).run();
}

interface MeRow {
  member_code: string; full_name: string; email: string; status: MemberStatus; representation_status: RepresentationStatus; created_at: string; country: string; city: string;
  whatsapp_e164: string; profession: Profession; profession_other: string | null; weekly_availability: WeeklyAvailability; twelve_month_goal: string; locale: 'fr' | 'en';
  marketing_consent: number; display_name: string | null; bio: string | null; directory_visible: number; share_whatsapp: number; rules_accepted_at: string | null;
  community_blocked: number; is_rep: number; unread: number;
}

export async function getMe(db: D1Database, memberId: string): Promise<MemberMe> {
  const [r, programs] = await Promise.all([
    db
      .prepare(
        `SELECT m.*, pr.display_name, pr.bio, pr.directory_visible, pr.share_whatsapp, pr.rules_accepted_at, pr.community_blocked, (rep.member_id IS NOT NULL) AS is_rep,
          (SELECT COUNT(*) FROM notifications n WHERE (n.member_id = m.id OR (n.member_id IS NULL AND EXISTS (SELECT 1 FROM contents c WHERE c.id = n.content_id AND c.status = 'published')))
            AND n.created_at > COALESCE(pr.notifications_seen_at, m.created_at)) AS unread
         FROM members m JOIN profiles pr ON pr.member_id = m.id ${REP_JOIN} WHERE m.id = ?1`,
      )
      .bind(memberId)
      .first<MeRow>(),
    db.prepare('SELECT s.code FROM member_programs mp JOIN services s ON s.id = mp.service_id WHERE mp.member_id = ?1 ORDER BY s.sort_order').bind(memberId).all<{ code: Program }>(),
  ]);
  if (!r) throw new Error('member_missing');
  return {
    memberCode: r.member_code, fullName: r.full_name, email: r.email, status: r.status, representationStatus: r.representation_status, createdAt: r.created_at,
    profile: {
      country: r.country, city: r.city, whatsapp: r.whatsapp_e164, profession: r.profession, professionOther: r.profession_other, weeklyAvailability: r.weekly_availability,
      twelveMonthGoal: r.twelve_month_goal, programs: programs.results.map((p) => p.code), locale: r.locale, marketingConsent: r.marketing_consent === 1,
      displayName: r.display_name, bio: r.bio, directoryVisible: r.directory_visible === 1, shareWhatsapp: r.share_whatsapp === 1,
    },
    community: r.community_blocked === 1 ? 'blocked' : r.status !== 'approved' ? 'needs_approval' : r.rules_accepted_at && r.display_name ? 'open' : 'needs_rules',
    isRepresentative: r.is_rep === 1,
    unread: r.unread,
  };
}

export function updateProfileStatements(db: D1Database, memberId: string, d: MemberProfileData): D1PreparedStatement[] {
  const now = nowIso();
  return [
    db
      .prepare(
        `UPDATE members SET country=?2, city=?3, whatsapp_e164=?4, profession=?5, profession_other=?6, weekly_availability=?7, twelve_month_goal=?8, locale=?9,
           marketing_consent_at = CASE WHEN ?10 = 1 AND marketing_consent = 0 THEN ?11 ELSE marketing_consent_at END,
           marketing_confirmed_at = CASE WHEN ?10 = 1 AND marketing_consent = 0 THEN NULL ELSE marketing_confirmed_at END,
           marketing_unsubscribed_at = CASE WHEN ?10 = 1 THEN NULL WHEN marketing_consent = 1 THEN ?11 ELSE marketing_unsubscribed_at END,
           marketing_consent=?10, updated_at=?11 WHERE id=?1`,
      )
      .bind(memberId, d.country, d.city, d.whatsapp, d.profession, d.professionOther ?? null, d.weeklyAvailability, d.twelveMonthGoal, d.locale, d.marketingConsent ? 1 : 0, now),
    // Le nom affiché reste obligatoire pour qui participe déjà à la communauté : il est conservé s'il est vidé.
    db
      .prepare('UPDATE profiles SET display_name=COALESCE(?2, CASE WHEN rules_accepted_at IS NOT NULL THEN display_name END), bio=?3, directory_visible=?4, share_whatsapp=?5, updated_at=?6 WHERE member_id=?1')
      .bind(memberId, d.displayName ?? null, d.bio ?? null, d.directoryVisible ? 1 : 0, d.directoryVisible && d.shareWhatsapp ? 1 : 0, now),
    db.prepare('DELETE FROM member_programs WHERE member_id = ?1').bind(memberId),
    ...[...new Set(d.programs)].map((code) =>
      db.prepare("INSERT INTO member_programs (member_id, service_id, created_at) SELECT ?1, id, ?2 FROM services WHERE code = ?3 AND status = 'active'").bind(memberId, now, code),
    ),
  ];
}

export async function joinCommunity(db: D1Database, memberId: string, displayName: string): Promise<void> {
  await db.prepare('UPDATE profiles SET display_name = ?2, rules_accepted_at = ?3, updated_at = ?3 WHERE member_id = ?1').bind(memberId, displayName, nowIso()).run();
}

export async function listNotifications(db: D1Database, memberId: string): Promise<MemberNotification[]> {
  const { results } = await db
    .prepare(
      `SELECT n.id, n.kind, n.created_at, c.title_fr, c.title_en, n.created_at > COALESCE(pr.notifications_seen_at, m.created_at) AS unread
       FROM notifications n JOIN members m ON m.id = ?1 JOIN profiles pr ON pr.member_id = m.id LEFT JOIN contents c ON c.id = n.content_id
       WHERE (n.member_id = ?1 OR n.member_id IS NULL) AND (n.content_id IS NULL OR c.status = 'published') ORDER BY n.created_at DESC LIMIT 50`,
    )
    .bind(memberId)
    .all<{ id: string; kind: NotificationKind; created_at: string; title_fr: string | null; title_en: string | null; unread: number }>();
  return results.map((r) => ({ id: r.id, kind: r.kind, titleFr: r.title_fr, titleEn: r.title_en, createdAt: r.created_at, unread: r.unread === 1 }));
}

export const markNotificationsSeen = (db: D1Database, memberId: string) =>
  db.prepare('UPDATE profiles SET notifications_seen_at = ?2 WHERE member_id = ?1').bind(memberId, nowIso()).run();

export async function listMemberPayments(db: D1Database, memberId: string): Promise<MemberPayment[]> {
  const { results } = await db
    .prepare(
      `SELECT p.receipt_number, o.installment, o.currency, o.amount_minor, p.fee_minor, p.charged_minor, p.verified_at, (r.id IS NOT NULL) AS refunded
       FROM payments p JOIN orders o ON o.id = p.order_id LEFT JOIN refunds r ON r.payment_id = p.id
       WHERE o.member_id = ?1 AND p.status = 'SUCCESS' AND p.receipt_number IS NOT NULL ORDER BY p.verified_at DESC`,
    )
    .bind(memberId)
    .all<{ receipt_number: string; installment: number; currency: string; amount_minor: number; fee_minor: number; charged_minor: number; verified_at: string; refunded: number }>();
  return results.map((r) => ({
    receiptNumber: r.receipt_number, installment: r.installment, currency: r.currency, amountMinor: r.amount_minor, feeMinor: r.fee_minor, chargedMinor: r.charged_minor, paidAt: r.verified_at, refunded: r.refunded === 1,
  }));
}

export async function listMemberMessages(db: D1Database, memberId: string): Promise<MemberMessage[]> {
  const { results } = await db
    .prepare('SELECT id, subject, message, created_at, reply, replied_at FROM contact_messages WHERE member_id = ?1 ORDER BY created_at DESC LIMIT 100')
    .bind(memberId)
    .all<{ id: string; subject: string; message: string; created_at: string; reply: string | null; replied_at: string | null }>();
  return results.map((r) => ({ id: r.id, subject: r.subject, message: r.message, createdAt: r.created_at, reply: r.reply, repliedAt: r.replied_at }));
}

// ——— Administration ———

export async function getAccount(db: D1Database, memberId: string): Promise<AdminAccount> {
  const r = await db.prepare('SELECT last_login_at, account_status, community_blocked FROM profiles WHERE member_id = ?1').bind(memberId).first<{ last_login_at: string | null; account_status: string; community_blocked: number }>();
  return { lastLoginAt: r?.last_login_at ?? null, suspended: r?.account_status === 'suspended', communityBlocked: r?.community_blocked === 1 };
}

export async function updateAccount(db: D1Database, memberId: string, d: { suspended?: boolean; communityBlocked?: boolean }): Promise<void> {
  await ensureProfile(db, memberId);
  const stmts: D1PreparedStatement[] = [];
  if (d.suspended !== undefined) {
    stmts.push(db.prepare('UPDATE profiles SET account_status = ?2, updated_at = ?3 WHERE member_id = ?1').bind(memberId, d.suspended ? 'suspended' : 'active', nowIso()));
    if (d.suspended) stmts.push(db.prepare('DELETE FROM member_sessions WHERE member_id = ?1').bind(memberId));
  }
  if (d.communityBlocked !== undefined) stmts.push(db.prepare('UPDATE profiles SET community_blocked = ?2, updated_at = ?3 WHERE member_id = ?1').bind(memberId, d.communityBlocked ? 1 : 0, nowIso()));
  if (stmts.length) await db.batch(stmts);
}
