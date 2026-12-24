import type { AdminContent, Content, ContentInput, ContentLesson, ContentParticipant, ContentStatus, MemberContent, ParticipationStatus } from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';

interface Row {
  id: string; kind: Content['kind']; program: Content['program']; title_fr: string; title_en: string | null; body_fr: string; body_en: string | null;
  url: string | null; location: string | null; starts_at: string | null; ends_at: string | null; lessons: string; status: ContentStatus;
  published_at: string | null;
}

const toDto = (r: Row): Content => ({
  id: r.id, kind: r.kind, program: r.program, titleFr: r.title_fr, titleEn: r.title_en, bodyFr: r.body_fr, bodyEn: r.body_en, url: r.url,
  location: r.location, startsAt: r.starts_at, endsAt: r.ends_at, lessons: JSON.parse(r.lessons) as ContentLesson[], publishedAt: r.published_at,
});

const ADMIN_SELECT = `SELECT c.*, (SELECT COUNT(*) FROM participations p WHERE p.content_id = c.id AND p.status <> 'cancelled') AS participants FROM contents c`;
const toAdmin = (r: Row & { participants: number }): AdminContent => ({ ...toDto(r), status: r.status, participants: r.participants });

export async function listAdminContents(db: D1Database): Promise<AdminContent[]> {
  const { results } = await db.prepare(`${ADMIN_SELECT} ORDER BY c.created_at DESC LIMIT 500`).all<Row & { participants: number }>();
  return results.map(toAdmin);
}
export async function getAdminContent(db: D1Database, id: string): Promise<AdminContent | null> {
  const r = await db.prepare(`${ADMIN_SELECT} WHERE c.id = ?1`).bind(id).first<Row & { participants: number }>();
  return r ? toAdmin(r) : null;
}

/** Crée ou modifie un contenu. La première publication prévient tous les membres, une seule fois (identifiant fixe). */
export async function saveContent(db: D1Database, id: string | null, d: ContentInput): Promise<string> {
  const now = nowIso();
  const key = id ?? newId();
  const publishedAt = d.status === 'published' ? now : null;
  const stmts = [
    db
      .prepare(
        `INSERT INTO contents (id, kind, program, title_fr, title_en, body_fr, body_en, url, location, starts_at, ends_at, lessons, status, published_at, created_at, updated_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?15)
         ON CONFLICT (id) DO UPDATE SET program=?3, title_fr=?4, title_en=?5, body_fr=?6, body_en=?7, url=?8, location=?9, starts_at=?10, ends_at=?11,
           lessons=?12, status=?13, published_at=COALESCE(published_at, ?14), updated_at=?15`,
      )
      .bind(key, d.kind, d.program, d.titleFr, d.titleEn, d.bodyFr, d.bodyEn, d.url, d.location, d.startsAt, d.endsAt, JSON.stringify(d.lessons), d.status, publishedAt, now),
  ];
  if (publishedAt) {
    stmts.push(db.prepare('INSERT OR IGNORE INTO notifications (id, member_id, kind, content_id, created_at) VALUES (?1, NULL, ?2, ?3, ?4)').bind(`published:${key}`, `new_${d.kind}`, key, now));
  }
  await db.batch(stmts);
  return key;
}

export async function listParticipants(db: D1Database, contentId: string): Promise<ContentParticipant[]> {
  const { results } = await db
    .prepare(
      `SELECT p.member_id, m.full_name, m.whatsapp_e164, p.status,
        (SELECT COUNT(*) FROM lesson_progress l WHERE l.member_id = p.member_id AND l.content_id = p.content_id) AS done
       FROM participations p JOIN members m ON m.id = p.member_id AND m.deleted_at IS NULL
       WHERE p.content_id = ?1 AND p.status <> 'cancelled' ORDER BY m.full_name LIMIT 1000`,
    )
    .bind(contentId)
    .all<{ member_id: string; full_name: string; whatsapp_e164: string; status: ParticipationStatus; done: number }>();
  return results.map((r) => ({ memberId: r.member_id, fullName: r.full_name, whatsapp: r.whatsapp_e164, status: r.status, lessonsDone: r.done }));
}

export async function setAttendance(db: D1Database, contentId: string, memberId: string, status: 'registered' | 'attended'): Promise<boolean> {
  const r = await db
    .prepare("UPDATE participations SET status = ?3, updated_at = ?4 WHERE content_id = ?1 AND member_id = ?2 AND status IN ('registered','attended')")
    .bind(contentId, memberId, status, nowIso())
    .run();
  return (r.meta.changes ?? 0) > 0;
}

// ——— Vue du membre ———

/** Contenus publiés, plus ceux auxquels le membre a participé (historique). */
export async function listMemberContents(db: D1Database, memberId: string): Promise<MemberContent[]> {
  const [contents, progress] = await Promise.all([
    db
      .prepare(
        `SELECT c.*, p.status AS participation FROM contents c LEFT JOIN participations p ON p.content_id = c.id AND p.member_id = ?1
         WHERE c.status = 'published' OR (c.status = 'archived' AND p.status IN ('attended','completed'))
         ORDER BY c.published_at DESC LIMIT 300`,
      )
      .bind(memberId)
      .all<Row & { participation: ParticipationStatus | null }>(),
    db.prepare('SELECT content_id, lesson_id FROM lesson_progress WHERE member_id = ?1').bind(memberId).all<{ content_id: string; lesson_id: string }>(),
  ]);
  return contents.results.map((r) => {
    const participation = r.participation === 'cancelled' ? null : r.participation;
    return {
      ...toDto(r),
      // Le lien d'un événement (visioconférence) n'est donné qu'aux inscrits.
      url: r.kind === 'event' && !participation ? null : r.url,
      participation,
      lessonsDone: progress.results.filter((l) => l.content_id === r.id).map((l) => l.lesson_id),
    };
  });
}

export async function getPublished(db: D1Database, id: string): Promise<Content | null> {
  const r = await db.prepare("SELECT * FROM contents WHERE id = ?1 AND status = 'published'").bind(id).first<Row>();
  return r ? toDto(r) : null;
}

export async function setParticipation(db: D1Database, memberId: string, contentId: string, registered: boolean): Promise<void> {
  const now = nowIso();
  await db
    .prepare(
      registered
        ? `INSERT INTO participations (member_id, content_id, status, created_at, updated_at) VALUES (?1,?2,'registered',?3,?3)
           ON CONFLICT (member_id, content_id) DO UPDATE SET status = 'registered', updated_at = ?3 WHERE status = 'cancelled'`
        : `UPDATE participations SET status = 'cancelled', updated_at = ?3 WHERE member_id = ?1 AND content_id = ?2 AND status = 'registered'`,
    )
    .bind(memberId, contentId, now)
    .run();
}

/** Coche une leçon ; la formation passe à « terminée » quand toutes les leçons sont faites. */
export async function setLesson(db: D1Database, memberId: string, training: Content, lessonId: string, done: boolean): Promise<void> {
  const now = nowIso();
  await setParticipation(db, memberId, training.id, true);
  await db
    .prepare(
      done
        ? 'INSERT OR IGNORE INTO lesson_progress (member_id, content_id, lesson_id, done_at) VALUES (?1,?2,?3,?4)'
        : 'DELETE FROM lesson_progress WHERE member_id = ?1 AND content_id = ?2 AND lesson_id = ?3 AND ?4 IS NOT NULL',
    )
    .bind(memberId, training.id, lessonId, now)
    .run();
  const { results } = await db.prepare('SELECT lesson_id FROM lesson_progress WHERE member_id = ?1 AND content_id = ?2').bind(memberId, training.id).all<{ lesson_id: string }>();
  const finished = new Set(results.map((r) => r.lesson_id));
  const status = training.lessons.every((l) => finished.has(l.id)) ? 'completed' : 'registered';
  await db.prepare('UPDATE participations SET status = ?3, updated_at = ?4 WHERE member_id = ?1 AND content_id = ?2 AND status <> ?3').bind(memberId, training.id, status, now).run();
}

/** Rappel la veille d'un événement, une seule fois par inscrit. */
export async function queueEventReminders(db: D1Database): Promise<void> {
  const now = new Date();
  await db
    .prepare(
      `INSERT OR IGNORE INTO notifications (id, member_id, kind, content_id, created_at)
       SELECT 'tomorrow:' || p.content_id || ':' || p.member_id, p.member_id, 'event_tomorrow', p.content_id, ?1
       FROM participations p JOIN contents c ON c.id = p.content_id
       WHERE c.kind = 'event' AND c.status = 'published' AND p.status = 'registered' AND c.starts_at > ?1 AND c.starts_at <= ?2`,
    )
    .bind(now.toISOString(), new Date(now.getTime() + 24 * 3_600_000).toISOString())
    .run();
}
