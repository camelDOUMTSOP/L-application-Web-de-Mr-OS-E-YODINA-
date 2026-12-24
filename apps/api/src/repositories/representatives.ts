import type { AdminRepresentatives, RepresentativeData, RepresentativeReport, RepresentativeSpace, RepresentativeStatus } from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';
import { notifyStatement } from './community';

interface Row { member_id: string; country: string; city: string | null; status: RepresentativeStatus; starts_on: string; ends_on: string }
interface ReportRow { id: string; member_id: string; month: string; activities: string; participants: number; needs: string | null; reviewed_at: string | null }

const toData = (r: Row): RepresentativeData => ({ country: r.country, city: r.city, status: r.status, startsOn: r.starts_on, endsOn: r.ends_on });
const toReport = (r: ReportRow): RepresentativeReport => ({ id: r.id, month: r.month, activities: r.activities, participants: r.participants, needs: r.needs, reviewedAt: r.reviewed_at });

/** Espace du représentant en exercice, sinon null. */
export async function getSpace(db: D1Database, memberId: string): Promise<RepresentativeSpace | null> {
  const r = await db
    .prepare(
      `SELECT rep.* FROM representatives rep JOIN members m ON m.id = rep.member_id
       WHERE rep.member_id = ?1 AND rep.status = 'active' AND m.representation_status = 'approved' AND date('now') BETWEEN rep.starts_on AND rep.ends_on`,
    )
    .bind(memberId)
    .first<Row>();
  if (!r) return null;
  const [count, reports] = await Promise.all([
    db
      .prepare("SELECT COUNT(*) AS n FROM members WHERE deleted_at IS NULL AND status = 'approved' AND country = ?1 AND (?2 IS NULL OR lower(trim(city)) = lower(trim(?2)))")
      .bind(r.country, r.city)
      .first<{ n: number }>(),
    db.prepare('SELECT * FROM representative_reports WHERE member_id = ?1 ORDER BY month DESC LIMIT 60').bind(memberId).all<ReportRow>(),
  ]);
  return { ...toData(r), membersInTerritory: count?.n ?? 0, reports: reports.results.map(toReport) };
}

/** Un rapport par mois : le renvoyer le remplace, tant que YODINA ne l'a pas lu. */
export async function saveReport(db: D1Database, memberId: string, d: { month: string; activities: string; participants: number; needs?: string }): Promise<boolean> {
  const r = await db
    .prepare(
      `INSERT INTO representative_reports (id, member_id, month, activities, participants, needs, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?7)
       ON CONFLICT (member_id, month) DO UPDATE SET activities = ?4, participants = ?5, needs = ?6, updated_at = ?7 WHERE reviewed_at IS NULL`,
    )
    .bind(newId(), memberId, d.month, d.activities, d.participants, d.needs ?? null, nowIso())
    .run();
  return (r.meta.changes ?? 0) > 0;
}

export async function listRepresentatives(db: D1Database): Promise<AdminRepresentatives> {
  const [reps, reports, toAssign] = await Promise.all([
    db
      .prepare('SELECT rep.*, m.full_name, m.member_code FROM representatives rep JOIN members m ON m.id = rep.member_id WHERE m.deleted_at IS NULL ORDER BY rep.country, m.full_name LIMIT 1000')
      .all<Row & { full_name: string; member_code: string }>(),
    db.prepare('SELECT * FROM representative_reports ORDER BY month DESC LIMIT 2000').all<ReportRow>(),
    db
      .prepare(
        `SELECT m.id, m.full_name, m.member_code, m.country, COALESCE(m.representation_city, m.city) AS city FROM members m
         WHERE m.deleted_at IS NULL AND m.representation_status = 'approved' AND NOT EXISTS (SELECT 1 FROM representatives r WHERE r.member_id = m.id) ORDER BY m.full_name LIMIT 500`,
      )
      .all<{ id: string; full_name: string; member_code: string; country: string; city: string }>(),
  ]);
  return {
    items: reps.results.map((r) => ({ ...toData(r), memberId: r.member_id, fullName: r.full_name, memberCode: r.member_code, reports: reports.results.filter((x) => x.member_id === r.member_id).map(toReport) })),
    toAssign: toAssign.results.map((r) => ({ memberId: r.id, fullName: r.full_name, memberCode: r.member_code, country: r.country, city: r.city })),
  };
}

export async function saveRepresentative(db: D1Database, memberId: string, d: RepresentativeData): Promise<void> {
  const before = await db.prepare('SELECT status FROM representatives WHERE member_id = ?1').bind(memberId).first<{ status: string }>();
  const stmts = [
    db
      .prepare(
        `INSERT INTO representatives (member_id, country, city, status, starts_on, ends_on, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?7)
         ON CONFLICT (member_id) DO UPDATE SET country = ?2, city = ?3, status = ?4, starts_on = ?5, ends_on = ?6, updated_at = ?7`,
      )
      .bind(memberId, d.country, d.city, d.status, d.startsOn, d.endsOn, nowIso()),
  ];
  if (d.status === 'active' && before?.status !== 'active') stmts.push(notifyStatement(db, memberId, 'representative_active'));
  await db.batch(stmts);
}

export async function markReportReviewed(db: D1Database, id: string): Promise<boolean> {
  const r = await db.prepare('UPDATE representative_reports SET reviewed_at = COALESCE(reviewed_at, ?2) WHERE id = ?1').bind(id, nowIso()).run();
  return (r.meta.changes ?? 0) > 0;
}
