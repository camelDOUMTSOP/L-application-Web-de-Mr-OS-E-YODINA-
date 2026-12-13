import {
  REPRESENTATION_POSITIVE,
  type AdminMemberDetail,
  type AdminMemberSummary,
  type AdminStats,
  type Distribution,
  type MemberFilters,
  type MemberStatus,
  type Paginated,
  type RegistrationData,
  type RepresentationStatus,
} from '@yodina/shared';
import { emptyToNull, escapeLike } from '../lib/normalize';
import { nowIso } from '../lib/ids';

// ---------- Écriture ----------

export interface NewMemberMeta {
  id: string;
  memberCode: string;
  emailNormalized: string;
  legalVersion: string;
}

/**
 * Prépare l'insertion atomique d'un membre et de ses choix (à exécuter dans `db.batch`).
 * Le premier élément du lot est l'INSERT du membre : un doublon d'email le fait échouer
 * (contrainte UNIQUE) et annule tout le lot.
 */
export function insertMemberStatements(db: D1Database, d: RegistrationData, m: NewMemberMeta): D1PreparedStatement[] {
  const now = nowIso();
  const positive = (REPRESENTATION_POSITIVE as readonly string[]).includes(d.representationInterest);
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO members (
          id, member_code, full_name, email, email_normalized, country, city, whatsapp_e164,
          profession, profession_other, interests_other, motivations_other, main_objective, objective_details,
          experience_level, weekly_availability, twelve_month_goal, engagement_level,
          representation_interest, representation_country, representation_city, representation_motivation,
          representation_experience, representation_contribution, representation_status, status,
          terms_accepted_at, privacy_accepted_at, age_confirmed_at, legal_version,
          marketing_consent, marketing_consent_at, locale, created_at, updated_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?,?,?,?,?,?,?,?)`,
      )
      .bind(
        m.id, m.memberCode, d.fullName, d.email, m.emailNormalized, d.country, d.city, d.whatsapp,
        d.profession, emptyToNull(d.professionOther), emptyToNull(d.interestsOther), emptyToNull(d.motivationsOther),
        d.mainObjective, emptyToNull(d.objectiveDetails), d.experienceLevel, d.weeklyAvailability, d.twelveMonthGoal,
        d.engagementLevel, d.representationInterest, emptyToNull(d.representationCountry), emptyToNull(d.representationCity),
        emptyToNull(d.representationMotivation), emptyToNull(d.representationExperience), emptyToNull(d.representationContribution),
        positive ? 'interested' : 'none',
        now, now, now, m.legalVersion,
        d.marketingConsent ? 1 : 0, d.marketingConsent ? now : null, d.locale, now, now,
      ),
  ];
  const choice = db.prepare('INSERT INTO member_choices (member_id, category, value) VALUES (?1,?2,?3)');
  for (const v of new Set(d.interests)) stmts.push(choice.bind(m.id, 'interest', v));
  for (const v of new Set(d.motivations)) stmts.push(choice.bind(m.id, 'motivation', v));
  for (const v of new Set(d.participationTypes)) stmts.push(choice.bind(m.id, 'participation', v));
  const prog = db.prepare(
    "INSERT INTO member_programs (member_id, service_id, created_at) SELECT ?1, id, ?2 FROM services WHERE code = ?3 AND status = 'active'",
  );
  for (const code of new Set(d.programs)) stmts.push(prog.bind(m.id, now, code));
  return stmts;
}

export async function findByEmail(db: D1Database, emailNormalized: string) {
  return db
    .prepare('SELECT id, member_code, email, locale FROM members WHERE email_normalized = ?1 AND deleted_at IS NULL')
    .bind(emailNormalized)
    .first<{ id: string; member_code: string; email: string; locale: 'fr' | 'en' }>();
}

export async function updateMember(
  db: D1Database,
  id: string,
  patch: { status?: MemberStatus; representationStatus?: RepresentationStatus; adminNote?: string | null },
): Promise<void> {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.status !== undefined) { sets.push('status = ?'); params.push(patch.status); }
  if (patch.representationStatus !== undefined) { sets.push('representation_status = ?'); params.push(patch.representationStatus); }
  if (patch.adminNote !== undefined) { sets.push('admin_note = ?'); params.push(emptyToNull(patch.adminNote)); }
  sets.push('updated_at = ?');
  params.push(nowIso(), id);
  await db.prepare(`UPDATE members SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`).bind(...params).run();
}

export async function setMarketingConfirmed(db: D1Database, id: string): Promise<boolean> {
  const now = nowIso();
  const r = await db
    .prepare('UPDATE members SET marketing_confirmed_at = COALESCE(marketing_confirmed_at, ?1), updated_at = ?1 WHERE id = ?2 AND marketing_consent = 1 AND marketing_unsubscribed_at IS NULL AND deleted_at IS NULL')
    .bind(now, id)
    .run();
  return (r.meta.changes ?? 0) > 0;
}

export async function setMarketingUnsubscribed(db: D1Database, id: string): Promise<boolean> {
  const now = nowIso();
  const r = await db
    .prepare('UPDATE members SET marketing_consent = 0, marketing_unsubscribed_at = COALESCE(marketing_unsubscribed_at, ?1), updated_at = ?1 WHERE id = ?2 AND deleted_at IS NULL')
    .bind(now, id)
    .run();
  return (r.meta.changes ?? 0) > 0;
}

// ---------- Lecture ----------

interface MemberRow {
  id: string;
  member_code: string;
  full_name: string;
  email: string;
  country: string;
  city: string;
  whatsapp_e164: string;
  profession: string;
  profession_other: string | null;
  interests_other: string | null;
  motivations_other: string | null;
  main_objective: string;
  objective_details: string | null;
  experience_level: string;
  weekly_availability: string;
  twelve_month_goal: string;
  engagement_level: string;
  representation_interest: string;
  representation_country: string | null;
  representation_city: string | null;
  representation_motivation: string | null;
  representation_experience: string | null;
  representation_contribution: string | null;
  representation_status: RepresentationStatus;
  status: MemberStatus;
  terms_accepted_at: string;
  privacy_accepted_at: string;
  legal_version: string;
  marketing_consent: number;
  marketing_confirmed_at: string | null;
  locale: 'fr' | 'en';
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export function buildWhere(f: MemberFilters): { sql: string; params: unknown[] } {
  const w = ['m.deleted_at IS NULL'];
  const p: unknown[] = [];
  if (f.q) {
    const like = `%${escapeLike(f.q.toLowerCase())}%`;
    const digits = f.q.replace(/[^\d+]/g, '');
    const conds = [
      "lower(m.full_name) LIKE ? ESCAPE '\\'",
      "m.email_normalized LIKE ? ESCAPE '\\'",
      "lower(m.member_code) LIKE ? ESCAPE '\\'",
      "lower(m.city) LIKE ? ESCAPE '\\'",
    ];
    p.push(like, like, like, like);
    if (digits.length >= 3) {
      conds.push("m.whatsapp_e164 LIKE ? ESCAPE '\\'");
      p.push(`%${escapeLike(digits)}%`);
    }
    w.push(`(${conds.join(' OR ')})`);
  }
  if (f.country) { w.push('m.country = ?'); p.push(f.country); }
  if (f.city) { w.push("lower(m.city) LIKE ? ESCAPE '\\"); p.push(`%${escapeLike(f.city.toLowerCase())}%`); }
  if (f.profession) { w.push('m.profession = ?'); p.push(f.profession); }
  if (f.status) { w.push('m.status = ?'); p.push(f.status); }
  if (f.representation) { w.push('m.representation_status = ?'); p.push(f.representation); }
  if (f.program) {
    w.push('EXISTS (SELECT 1 FROM member_programs mp JOIN services s ON s.id = mp.service_id WHERE mp.member_id = m.id AND s.code = ?)');
    p.push(f.program);
  }
  if (f.from) { w.push('m.created_at >= ?'); p.push(`${f.from}T00:00:00.000Z`); }
  if (f.to) {
    const next = new Date(`${f.to}T00:00:00.000Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    w.push('m.created_at < ?');
    p.push(next.toISOString());
  }
  return { sql: w.join(' AND '), params: p };
}

async function programsFor(db: D1Database, ids: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (ids.length === 0) return map;
  const marks = ids.map(() => '?').join(',');
  const { results } = await db
    .prepare(`SELECT mp.member_id AS id, s.code AS code FROM member_programs mp JOIN services s ON s.id = mp.service_id WHERE mp.member_id IN (${marks}) ORDER BY s.sort_order`)
    .bind(...ids)
    .all<{ id: string; code: string }>();
  for (const r of results) map.set(r.id, [...(map.get(r.id) ?? []), r.code]);
  return map;
}

const toSummary = (r: MemberRow, programs: string[]): AdminMemberSummary => ({
  id: r.id,
  memberCode: r.member_code,
  fullName: r.full_name,
  email: r.email,
  country: r.country,
  city: r.city,
  profession: r.profession,
  status: r.status,
  representationStatus: r.representation_status,
  programs,
  createdAt: r.created_at,
});

export async function listMembers(db: D1Database, f: MemberFilters, page: number, pageSize: number): Promise<Paginated<AdminMemberSummary>> {
  const { sql, params } = buildWhere(f);
  const total = (await db.prepare(`SELECT COUNT(*) AS n FROM members m WHERE ${sql}`).bind(...params).first<{ n: number }>())?.n ?? 0;
  const { results } = await db
    .prepare(`SELECT m.* FROM members m WHERE ${sql} ORDER BY m.created_at DESC, m.id LIMIT ? OFFSET ?`)
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<MemberRow>();
  const progs = await programsFor(db, results.map((r) => r.id));
  return { items: results.map((r) => toSummary(r, progs.get(r.id) ?? [])), page, pageSize, total };
}

export async function getMemberDetail(db: D1Database, id: string): Promise<AdminMemberDetail | null> {
  const r = await db.prepare('SELECT * FROM members WHERE id = ?1 AND deleted_at IS NULL').bind(id).first<MemberRow>();
  if (!r) return null;
  const { results: choices } = await db
    .prepare('SELECT category, value FROM member_choices WHERE member_id = ?1 ORDER BY value')
    .bind(id)
    .all<{ category: string; value: string }>();
  const by = (c: string) => choices.filter((x) => x.category === c).map((x) => x.value);
  const progs = await programsFor(db, [id]);
  const same = (await db
    .prepare('SELECT COUNT(*) AS n FROM members WHERE whatsapp_e164 = ?1 AND id <> ?2 AND deleted_at IS NULL')
    .bind(r.whatsapp_e164, id)
    .first<{ n: number }>())?.n ?? 0;
  return {
    ...toSummary(r, progs.get(id) ?? []),
    whatsapp: r.whatsapp_e164,
    professionOther: r.profession_other,
    interests: by('interest'),
    interestsOther: r.interests_other,
    motivations: by('motivation'),
    motivationsOther: r.motivations_other,
    mainObjective: r.main_objective,
    objectiveDetails: r.objective_details,
    experienceLevel: r.experience_level,
    weeklyAvailability: r.weekly_availability,
    twelveMonthGoal: r.twelve_month_goal,
    participationTypes: by('participation'),
    engagementLevel: r.engagement_level,
    representationInterest: r.representation_interest,
    representationCountry: r.representation_country,
    representationCity: r.representation_city,
    representationMotivation: r.representation_motivation,
    representationExperience: r.representation_experience,
    representationContribution: r.representation_contribution,
    marketingConsent: r.marketing_consent === 1,
    marketingConfirmedAt: r.marketing_confirmed_at,
    termsAcceptedAt: r.terms_accepted_at,
    privacyAcceptedAt: r.privacy_accepted_at,
    legalVersion: r.legal_version,
    locale: r.locale,
    adminNote: r.admin_note,
    updatedAt: r.updated_at,
    sameWhatsappCount: same,
  };
}

export async function getMemberForEmail(db: D1Database, id: string) {
  const r = await db
    .prepare('SELECT id, member_code, full_name, email, locale FROM members WHERE id = ?1 AND deleted_at IS NULL')
    .bind(id)
    .first<{ id: string; member_code: string; full_name: string; email: string; locale: 'fr' | 'en' }>();
  if (!r) return null;
  const progs = await programsFor(db, [id]);
  return { ...r, programs: progs.get(id) ?? [] };
}

// ---------- Export ----------

export interface ExportRow {
  member_code: string;
  created_at: string;
  status: string;
  full_name: string;
  email: string;
  country: string;
  city: string;
  whatsapp_e164: string;
  profession: string;
  main_objective: string;
  experience_level: string;
  weekly_availability: string;
  engagement_level: string;
  representation_interest: string;
  representation_status: string;
  representation_country: string | null;
  representation_city: string | null;
  marketing_active: number;
  programs: string | null;
  interests: string | null;
  motivations: string | null;
  participation: string | null;
}

export async function exportMembers(db: D1Database, f: MemberFilters, limit: number): Promise<ExportRow[]> {
  const { sql, params } = buildWhere(f);
  const grp = (cat: string) =>
    `(SELECT group_concat(value, ' | ') FROM member_choices c WHERE c.member_id = m.id AND c.category = '${cat}')`;
  const { results } = await db
    .prepare(
      `SELECT m.member_code, m.created_at, m.status, m.full_name, m.email, m.country, m.city, m.whatsapp_e164,
        m.profession, m.main_objective, m.experience_level, m.weekly_availability, m.engagement_level,
        m.representation_interest, m.representation_status, m.representation_country, m.representation_city,
        (m.marketing_consent = 1 AND m.marketing_confirmed_at IS NOT NULL AND m.marketing_unsubscribed_at IS NULL) AS marketing_active,
        (SELECT group_concat(s.code, ' | ') FROM member_programs mp JOIN services s ON s.id = mp.service_id WHERE mp.member_id = m.id) AS programs,
        ${grp('interest')} AS interests, ${grp('motivation')} AS motivations, ${grp('participation')} AS participation
       FROM members m WHERE ${sql} ORDER BY m.created_at DESC, m.id LIMIT ?`,
    )
    .bind(...params, limit)
    .all<ExportRow>();
  return results;
}

// ---------- Statistiques ----------

const dist = (rows: { key: string; count: number }[]): Distribution[] => rows.map((r) => ({ key: r.key, count: r.count }));

export async function computeStats(db: D1Database, unreadMessages: number): Promise<AdminStats> {
  const live = 'm.deleted_at IS NULL';
  const now = Date.now();
  const d7 = new Date(now - 7 * 86400_000).toISOString();
  const d30 = new Date(now - 30 * 86400_000).toISOString();
  const one = async (sql: string, ...p: unknown[]) => (await db.prepare(sql).bind(...p).first<{ n: number }>())?.n ?? 0;
  const many = async (sql: string, limit?: number) => {
    const { results } = await db.prepare(sql + (limit ? ` LIMIT ${limit}` : '')).all<{ key: string; count: number }>();
    return dist(results);
  };
  const column = (col: string, limit?: number) =>
    many(`SELECT m.${col} AS key, COUNT(*) AS count FROM members m WHERE ${live} GROUP BY m.${col} ORDER BY count DESC, key`, limit);
  const choice = (cat: string) =>
    many(`SELECT c.value AS key, COUNT(*) AS count FROM member_choices c JOIN members m ON m.id = c.member_id WHERE ${live} AND c.category = '${cat}' GROUP BY c.value ORDER BY count DESC, key`);

  const [total, last7, last30, pending, repInterested, byCountry, byProfession, byProgram, byParticipation, byAvailability, byExperience, byEngagement, recentList] =
    await Promise.all([
      one(`SELECT COUNT(*) AS n FROM members m WHERE ${live}`),
      one(`SELECT COUNT(*) AS n FROM members m WHERE ${live} AND m.created_at >= ?1`, d7),
      one(`SELECT COUNT(*) AS n FROM members m WHERE ${live} AND m.created_at >= ?1`, d30),
      one(`SELECT COUNT(*) AS n FROM members m WHERE ${live} AND m.status = 'pending'`),
      one(`SELECT COUNT(*) AS n FROM members m WHERE ${live} AND m.representation_interest IN ('yes_country','yes_city','yes_local_leader')`),
      column('country', 15),
      column('profession'),
      many(`SELECT s.code AS key, COUNT(*) AS count FROM member_programs mp JOIN services s ON s.id = mp.service_id JOIN members m ON m.id = mp.member_id WHERE ${live} GROUP BY s.code ORDER BY count DESC, key`),
      choice('participation'),
      column('weekly_availability'),
      column('experience_level'),
      column('engagement_level'),
      listMembers(db, {}, 1, 8),
    ]);

  return {
    totalMembers: total,
    last7Days: last7,
    last30Days: last30,
    pending,
    representationInterested: repInterested,
    byCountry,
    byProfession,
    byProgram,
    byParticipation,
    byAvailability,
    byExperience,
    byEngagement,
    recent: recentList.items,
    unreadMessages,
  };
}
