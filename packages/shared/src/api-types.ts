import type {
  AdminRole,
  ContactStatus,
  Locale,
  MemberStatus,
  RepresentationStatus,
  TestimonialStatus,
} from './options.js';

/** Format d'erreur unique de l'API. */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    /** Erreurs par champ : clé = nom du champ, valeur = code d'erreur. */
    fields?: Record<string, string>;
  };
}

/** Réponse de POST /api/registrations. */
export type RegistrationResponse =
  | { outcome: 'created'; memberCode: string; programs: string[] }
  | { outcome: 'duplicate' };

export interface PublicTestimonial {
  id: string;
  displayName: string;
  country: string | null;
  content: string;
  locale: Locale;
}

// ---------- Administration ----------

export interface AdminMe {
  email: string;
  displayName: string | null;
  role: AdminRole;
}

export interface Distribution {
  key: string;
  count: number;
}

export interface AdminStats {
  totalMembers: number;
  last7Days: number;
  last30Days: number;
  pending: number;
  representationInterested: number;
  byCountry: Distribution[];
  byProfession: Distribution[];
  byProgram: Distribution[];
  byParticipation: Distribution[];
  byAvailability: Distribution[];
  byExperience: Distribution[];
  byEngagement: Distribution[];
  recent: AdminMemberSummary[];
  unreadMessages: number;
}

export interface AdminMemberSummary {
  id: string;
  memberCode: string;
  fullName: string;
  email: string;
  country: string;
  city: string;
  profession: string;
  status: MemberStatus;
  representationStatus: RepresentationStatus;
  programs: string[];
  createdAt: string;
}

export interface AdminMemberDetail extends AdminMemberSummary {
  whatsapp: string;
  professionOther: string | null;
  interests: string[];
  interestsOther: string | null;
  motivations: string[];
  motivationsOther: string | null;
  mainObjective: string;
  objectiveDetails: string | null;
  experienceLevel: string;
  weeklyAvailability: string;
  twelveMonthGoal: string;
  participationTypes: string[];
  engagementLevel: string;
  representationInterest: string;
  representationCountry: string | null;
  representationCity: string | null;
  representationMotivation: string | null;
  representationExperience: string | null;
  representationContribution: string | null;
  marketingConsent: boolean;
  marketingConfirmedAt: string | null;
  termsAcceptedAt: string;
  privacyAcceptedAt: string;
  legalVersion: string;
  locale: Locale;
  adminNote: string | null;
  updatedAt: string;
  /** Autres inscriptions avec le même numéro WhatsApp (signalement de doublon). */
  sameWhatsappCount: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface MemberFilters {
  q?: string;
  country?: string;
  city?: string;
  profession?: string;
  program?: string;
  status?: MemberStatus;
  representation?: RepresentationStatus;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  locale: Locale;
  status: ContactStatus;
  createdAt: string;
  /** Renseigné si le message vient de l'espace membre : la réponse y sera affichée. */
  memberId: string | null;
  reply: string | null;
}

export interface AdminTestimonial {
  id: string;
  displayName: string;
  country: string | null;
  content: string;
  locale: Locale;
  publicationConsent: boolean;
  photoConsent: boolean;
  status: TestimonialStatus;
  createdAt: string;
}
