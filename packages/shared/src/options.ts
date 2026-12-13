/** Codes stables stockés en base. Les libellés FR/EN vivent côté interface. */
export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

export const PROFESSIONS = [
  'student',
  'entrepreneur',
  'trader',
  'private_employee',
  'civil_servant',
  'freelance',
  'teacher',
  'job_seeker',
  'other',
] as const;

export const INTERESTS = [
  'reading',
  'sport',
  'entrepreneurship',
  'learning',
  'technology',
  'content_creation',
  'travel',
  'music',
  'volunteering',
  'personal_development',
  'other',
] as const;

export const MOTIVATIONS = [
  'confidence',
  'business',
  'digital_skills',
  'network',
  'training',
  'opportunities',
  'management',
  'sharing',
  'leadership',
  'other',
] as const;

export const MAIN_OBJECTIVES = [
  'confidence',
  'better_job',
  'start_business',
  'grow_business',
  'digital_work',
  'finances',
  'network',
  'leadership',
  'inspire_others',
  'better_future',
] as const;

export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export const WEEKLY_AVAILABILITIES = ['lt2', 'h2_5', 'h5_10', 'gt10', 'flexible'] as const;

export const PROGRAMS = [
  'personal_development',
  'business_entrepreneurship',
  'digital_technology',
] as const;

export const PARTICIPATION_TYPES = [
  'learner',
  'active',
  'mentor',
  'volunteer',
  'organizer',
  'local_rep',
] as const;

export const ENGAGEMENT_LEVELS = ['discover', 'regular', 'contribute', 'grow_community'] as const;

export const REPRESENTATION_INTERESTS = [
  'yes_country',
  'yes_city',
  'yes_local_leader',
  'maybe',
  'no',
] as const;

/** Réponses qui déclenchent les champs complémentaires de représentation. */
export const REPRESENTATION_POSITIVE = ['yes_country', 'yes_city', 'yes_local_leader'] as const;

export const MEMBER_STATUSES = ['pending', 'approved', 'rejected', 'archived'] as const;
export const REPRESENTATION_STATUSES = [
  'none',
  'interested',
  'under_review',
  'approved',
  'declined',
] as const;
export const ADMIN_ROLES = ['owner', 'manager', 'viewer'] as const;
export const CONTACT_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export const TESTIMONIAL_STATUSES = ['draft', 'pending', 'published', 'rejected'] as const;

export type Profession = (typeof PROFESSIONS)[number];
export type Interest = (typeof INTERESTS)[number];
export type Motivation = (typeof MOTIVATIONS)[number];
export type MainObjective = (typeof MAIN_OBJECTIVES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type WeeklyAvailability = (typeof WEEKLY_AVAILABILITIES)[number];
export type Program = (typeof PROGRAMS)[number];
export type ParticipationType = (typeof PARTICIPATION_TYPES)[number];
export type EngagementLevel = (typeof ENGAGEMENT_LEVELS)[number];
export type RepresentationInterest = (typeof REPRESENTATION_INTERESTS)[number];
export type MemberStatus = (typeof MEMBER_STATUSES)[number];
export type RepresentationStatus = (typeof REPRESENTATION_STATUSES)[number];
export type AdminRole = (typeof ADMIN_ROLES)[number];
export type ContactStatus = (typeof CONTACT_STATUSES)[number];
export type TestimonialStatus = (typeof TESTIMONIAL_STATUSES)[number];

/** Version des textes légaux acceptés (à incrémenter à chaque changement). */
export const LEGAL_VERSION = '2026-12-draft';
/** Âge minimum déclaré. Valeur à confirmer par la direction de YODINA. */
export const MIN_AGE = 18;
