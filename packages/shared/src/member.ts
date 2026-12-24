import { z } from 'zod';
import { LOCALES, PROFESSIONS, PROGRAMS, WEEKLY_AVAILABILITIES, type Locale, type MemberStatus, type Profession, type Program, type RepresentationStatus, type WeeklyAvailability } from './options.js';
import { toE164 } from './phone.js';
import { clean, country, optionalText, stringList, text } from './registration.js';

export const CONTENT_KINDS = ['training', 'event', 'resource', 'news'] as const;
export const CONTENT_STATUSES = ['draft', 'published', 'archived'] as const;
export const PARTICIPATION_STATUSES = ['registered', 'attended', 'completed', 'cancelled'] as const;
export const POST_STATUSES = ['visible', 'hidden', 'deleted'] as const;
export const REPRESENTATIVE_STATUSES = ['active', 'suspended', 'ended'] as const;
export const NOTIFICATION_KINDS = [
  'new_training', 'new_event', 'new_resource', 'new_news', 'event_tomorrow',
  'message_reply', 'post_reply', 'member_approved', 'representative_active',
] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];
export type ContentStatus = (typeof CONTENT_STATUSES)[number];
export type ParticipationStatus = (typeof PARTICIPATION_STATUSES)[number];
export type PostStatus = (typeof POST_STATUSES)[number];
export type RepresentativeStatus = (typeof REPRESENTATIVE_STATUSES)[number];
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

// ——— Saisies du membre ———

export const loginRequestSchema = z.object({
  email: z.string().transform(clean).pipe(z.email().max(254)),
  turnstileToken: z.string().min(1).max(4096),
});
export const loginTokenSchema = z.object({ token: z.string().min(20).max(128) });

export const memberProfileSchema = z
  .object({
    country,
    city: text(1, 100),
    whatsapp: z.string().transform(clean).refine((v) => toE164(v) !== null, 'invalid_phone').transform((v) => toE164(v) ?? v),
    profession: z.enum(PROFESSIONS),
    professionOther: optionalText(100),
    weeklyAvailability: z.enum(WEEKLY_AVAILABILITIES),
    twelveMonthGoal: text(10, 2000),
    programs: stringList(PROGRAMS),
    locale: z.enum(LOCALES),
    marketingConsent: z.boolean(),
    displayName: optionalText(40),
    bio: optionalText(300),
    directoryVisible: z.boolean(),
    shareWhatsapp: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.profession === 'other' && !v.professionOther) ctx.addIssue({ code: 'custom', path: ['professionOther'], message: 'required' });
    // On ne montre jamais le nom complet à la place d'un nom que le membre n'a pas choisi.
    if (v.directoryVisible && !v.displayName) ctx.addIssue({ code: 'custom', path: ['displayName'], message: 'required' });
  });
export type MemberProfileData = z.output<typeof memberProfileSchema>;

export const participationSchema = z.object({ registered: z.boolean() });
export const lessonSchema = z.object({ done: z.boolean() });
export const memberMessageSchema = z.object({ subject: text(3, 150), message: text(10, 3000) });
export const joinCommunitySchema = z.object({ displayName: text(2, 40), rulesAccepted: z.literal(true) });
export const postSchema = z.object({ body: text(2, 2000), parentId: z.uuid().nullable() });
export const representativeReportSchema = z.object({
  month: z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/),
  activities: text(10, 3000),
  participants: z.number().int().min(0).max(100_000),
  needs: optionalText(1500),
});

// ——— Saisies de l'administration ———

const httpsUrl = z.url({ protocol: /^https$/ }).max(500);
const nullable = (max: number) => z.string().transform(clean).pipe(z.string().max(max)).nullable().transform((v) => v || null);
export const contentLessonSchema = z.object({
  id: z.uuid(),
  titleFr: text(2, 150),
  titleEn: nullable(150),
  textFr: nullable(5000),
  textEn: nullable(5000),
  url: httpsUrl.nullable(),
});
export const contentInputSchema = z
  .object({
    kind: z.enum(CONTENT_KINDS),
    program: z.enum(PROGRAMS).nullable(),
    titleFr: text(2, 150),
    titleEn: nullable(150),
    bodyFr: text(2, 8000),
    bodyEn: nullable(8000),
    url: httpsUrl.nullable(),
    location: nullable(200),
    startsAt: z.iso.datetime().nullable(),
    endsAt: z.iso.datetime().nullable(),
    lessons: z.array(contentLessonSchema).max(40),
    status: z.enum(CONTENT_STATUSES),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'event' && !v.startsAt) ctx.addIssue({ code: 'custom', path: ['startsAt'], message: 'required' });
    if (v.startsAt && v.endsAt && v.endsAt < v.startsAt) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'invalid_value' });
    if (v.kind === 'training' && v.status === 'published' && v.lessons.length === 0) ctx.addIssue({ code: 'custom', path: ['lessons'], message: 'required' });
    if (v.kind === 'resource' && v.status === 'published' && !v.url) ctx.addIssue({ code: 'custom', path: ['url'], message: 'required' });
  });
export type ContentInput = z.output<typeof contentInputSchema>;
export type ContentLesson = z.output<typeof contentLessonSchema>;

export const attendanceSchema = z.object({ status: z.enum(['registered', 'attended']) });
export const messageReplySchema = z.object({ reply: text(2, 3000) });
export const postStatusSchema = z.object({ status: z.enum(['visible', 'hidden']) });
export const accountSchema = z.object({ suspended: z.boolean().optional(), communityBlocked: z.boolean().optional() });
export const representativeSchema = z
  .object({
    country,
    city: nullable(100),
    status: z.enum(REPRESENTATIVE_STATUSES),
    startsOn: z.iso.date(),
    endsOn: z.iso.date(),
  })
  .refine((v) => v.endsOn > v.startsOn, { path: ['endsOn'], message: 'invalid_value' });
export type RepresentativeData = z.output<typeof representativeSchema>;

// ——— Réponses ———

export interface Content {
  id: string;
  kind: ContentKind;
  program: Program | null;
  titleFr: string;
  titleEn: string | null;
  bodyFr: string;
  bodyEn: string | null;
  url: string | null;
  location: string | null;
  startsAt: string | null;
  endsAt: string | null;
  lessons: ContentLesson[];
  publishedAt: string | null;
}
export interface MemberContent extends Content {
  participation: ParticipationStatus | null;
  lessonsDone: string[];
}
export interface AdminContent extends Content {
  status: ContentStatus;
  participants: number;
}
export interface ContentParticipant {
  memberId: string;
  fullName: string;
  whatsapp: string;
  status: ParticipationStatus;
  lessonsDone: number;
}

export interface MemberMe {
  memberCode: string;
  fullName: string;
  email: string;
  status: MemberStatus;
  representationStatus: RepresentationStatus;
  createdAt: string;
  profile: {
    country: string;
    city: string;
    whatsapp: string;
    profession: Profession;
    professionOther: string | null;
    weeklyAvailability: WeeklyAvailability;
    twelveMonthGoal: string;
    programs: Program[];
    locale: Locale;
    marketingConsent: boolean;
    displayName: string | null;
    bio: string | null;
    directoryVisible: boolean;
    shareWhatsapp: boolean;
  };
  community: 'open' | 'needs_rules' | 'needs_approval' | 'blocked';
  isRepresentative: boolean;
  unread: number;
}

export interface MemberNotification {
  id: string;
  kind: NotificationKind;
  titleFr: string | null;
  titleEn: string | null;
  createdAt: string;
  unread: boolean;
}
export interface MemberPayment {
  receiptNumber: string;
  installment: number;
  currency: string;
  amountMinor: number;
  feeMinor: number;
  chargedMinor: number;
  paidAt: string;
  refunded: boolean;
}
export interface MemberPayments {
  items: MemberPayment[];
  /** Lien personnel de paiement, seulement pour un candidat accepté quand le paiement est ouvert. */
  paymentUrl: string | null;
}
export interface MemberMessage {
  id: string;
  subject: string;
  message: string;
  createdAt: string;
  reply: string | null;
  repliedAt: string | null;
}
export interface CommunityPost {
  id: string;
  author: string;
  country: string;
  isRepresentative: boolean;
  mine: boolean;
  body: string;
  createdAt: string;
  replies: CommunityPost[];
}
export interface DirectoryEntry {
  displayName: string;
  country: string;
  city: string;
  profession: Profession;
  bio: string | null;
  whatsapp: string | null;
  isRepresentative: boolean;
}
export interface RepresentativeReport {
  id: string;
  month: string;
  activities: string;
  participants: number;
  needs: string | null;
  reviewedAt: string | null;
}
export interface RepresentativeSpace extends RepresentativeData {
  /** Un nombre seulement : le représentant n'a pas accès aux données des membres. */
  membersInTerritory: number;
  reports: RepresentativeReport[];
}
export interface AdminRepresentative extends RepresentativeData {
  memberId: string;
  fullName: string;
  memberCode: string;
  reports: RepresentativeReport[];
}
export interface AdminRepresentatives {
  items: AdminRepresentative[];
  /** Candidats acceptés sans territoire. */
  toAssign: { memberId: string; fullName: string; memberCode: string; country: string; city: string }[];
}
export interface AdminPost {
  id: string;
  memberId: string;
  fullName: string;
  displayName: string | null;
  body: string;
  isReply: boolean;
  status: PostStatus;
  reports: number;
  communityBlocked: boolean;
  createdAt: string;
}
export interface AdminAccount {
  lastLoginAt: string | null;
  suspended: boolean;
  communityBlocked: boolean;
}
export interface AccessLinkResponse {
  url: string;
  emailQueued: boolean;
}
