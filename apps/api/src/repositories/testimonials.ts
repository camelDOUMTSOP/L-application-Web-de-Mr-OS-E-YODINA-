import type { AdminTestimonial, PublicTestimonial, TestimonialStatus } from '@yodina/shared';
import { newId, nowIso } from '../lib/ids';

interface Row {
  id: string;
  display_name: string;
  country: string | null;
  content: string;
  locale: 'fr' | 'en';
  publication_consent: number;
  photo_consent: number;
  status: TestimonialStatus;
  created_at: string;
}

const toAdmin = (r: Row): AdminTestimonial => ({
  id: r.id,
  displayName: r.display_name,
  country: r.country,
  content: r.content,
  locale: r.locale,
  publicationConsent: r.publication_consent === 1,
  photoConsent: r.photo_consent === 1,
  status: r.status,
  createdAt: r.created_at,
});

export async function listPublished(db: D1Database, locale?: 'fr' | 'en'): Promise<PublicTestimonial[]> {
  const base = "SELECT * FROM testimonials WHERE status = 'published' AND publication_consent = 1";
  const stmt = locale
    ? db.prepare(`${base} AND locale = ?1 ORDER BY created_at DESC LIMIT 12`).bind(locale)
    : db.prepare(`${base} ORDER BY created_at DESC LIMIT 12`);
  const { results } = await stmt.all<Row>();
  return results.map((r) => ({ id: r.id, displayName: r.display_name, country: r.country, content: r.content, locale: r.locale }));
}

export async function listAll(db: D1Database): Promise<AdminTestimonial[]> {
  const { results } = await db.prepare('SELECT * FROM testimonials ORDER BY created_at DESC LIMIT 200').all<Row>();
  return results.map(toAdmin);
}

export async function getTestimonial(db: D1Database, id: string): Promise<AdminTestimonial | null> {
  const r = await db.prepare('SELECT * FROM testimonials WHERE id = ?1').bind(id).first<Row>();
  return r ? toAdmin(r) : null;
}

export interface TestimonialWrite {
  displayName: string;
  country?: string | null;
  content: string;
  locale: 'fr' | 'en';
  publicationConsent: boolean;
  photoConsent: boolean;
  status: TestimonialStatus;
}

export async function createTestimonial(db: D1Database, t: TestimonialWrite): Promise<AdminTestimonial> {
  const id = newId();
  const now = nowIso();
  await db
    .prepare('INSERT INTO testimonials (id, display_name, country, content, locale, publication_consent, photo_consent, status, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?9)')
    .bind(id, t.displayName, t.country ?? null, t.content, t.locale, t.publicationConsent ? 1 : 0, t.photoConsent ? 1 : 0, t.status, now)
    .run();
  return (await getTestimonial(db, id))!;
}

export async function updateTestimonial(db: D1Database, id: string, t: TestimonialWrite): Promise<AdminTestimonial | null> {
  await db
    .prepare('UPDATE testimonials SET display_name=?1, country=?2, content=?3, locale=?4, publication_consent=?5, photo_consent=?6, status=?7, updated_at=?8 WHERE id=?9')
    .bind(t.displayName, t.country ?? null, t.content, t.locale, t.publicationConsent ? 1 : 0, t.photoConsent ? 1 : 0, t.status, nowIso(), id)
    .run();
  return getTestimonial(db, id);
}
