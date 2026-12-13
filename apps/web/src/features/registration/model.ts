import {
  REPRESENTATION_POSITIVE,
  callingCode,
  fieldErrors,
  isCountryCode,
  registrationSchema,
  toE164,
  type CountryCode,
  type EngagementLevel,
  type ExperienceLevel,
  type FieldErrorCode,
  type Interest,
  type Locale,
  type MainObjective,
  type Motivation,
  type ParticipationType,
  type Profession,
  type Program,
  type RepresentationInterest,
  type WeeklyAvailability,
} from '@yodina/shared';

export const STEP_COUNT = 7;
export type StepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Valeurs du formulaire (état d'interface ; `whatsapp` est calculé à l'envoi). */
export interface FormValues {
  fullName: string;
  email: string;
  country: string;
  city: string;
  whatsappCountry: string;
  whatsappNational: string;
  /** Vrai dès que la personne a choisi elle-même l'indicatif (on ne le change plus automatiquement). */
  whatsappCountryTouched: boolean;
  profession: Profession | '';
  professionOther: string;
  interests: Interest[];
  interestsOther: string;
  motivations: Motivation[];
  motivationsOther: string;
  mainObjective: MainObjective | '';
  objectiveDetails: string;
  experienceLevel: ExperienceLevel | '';
  weeklyAvailability: WeeklyAvailability | '';
  twelveMonthGoal: string;
  programs: Program[];
  participationTypes: ParticipationType[];
  engagementLevel: EngagementLevel | '';
  representationInterest: RepresentationInterest | '';
  representationCountry: string;
  representationCity: string;
  representationMotivation: string;
  representationExperience: string;
  representationContribution: string;
  termsAccepted: boolean;
  privacyAccepted: boolean;
  dataProcessingAccepted: boolean;
  ageConfirmed: boolean;
  marketingConsent: boolean;
}

export const defaultValues: FormValues = {
  fullName: '',
  email: '',
  country: '',
  city: '',
  whatsappCountry: 'CD',
  whatsappNational: '',
  whatsappCountryTouched: false,
  profession: '',
  professionOther: '',
  interests: [],
  interestsOther: '',
  motivations: [],
  motivationsOther: '',
  mainObjective: '',
  objectiveDetails: '',
  experienceLevel: '',
  weeklyAvailability: '',
  twelveMonthGoal: '',
  programs: [],
  participationTypes: [],
  engagementLevel: '',
  representationInterest: '',
  representationCountry: '',
  representationCity: '',
  representationMotivation: '',
  representationExperience: '',
  representationContribution: '',
  termsAccepted: false,
  privacyAccepted: false,
  dataProcessingAccepted: false,
  ageConfirmed: false,
  marketingConsent: false,
};

/** Champs (clés du schéma de l'API) validés à chaque étape, dans l'ordre d'affichage. */
export const STEP_FIELDS: Record<StepNumber, readonly string[]> = {
  1: ['fullName', 'email', 'country', 'city', 'whatsapp'],
  2: ['profession', 'professionOther'],
  3: ['interests', 'interestsOther'],
  4: [
    'motivations',
    'motivationsOther',
    'mainObjective',
    'objectiveDetails',
    'experienceLevel',
    'weeklyAvailability',
    'twelveMonthGoal',
  ],
  5: ['programs'],
  6: [
    'participationTypes',
    'engagementLevel',
    'representationInterest',
    'representationCountry',
    'representationCity',
    'representationMotivation',
    'representationExperience',
    'representationContribution',
  ],
  7: ['termsAccepted', 'privacyAccepted', 'dataProcessingAccepted', 'ageConfirmed', 'turnstileToken'],
};

export const STEPS: readonly StepNumber[] = [1, 2, 3, 4, 5, 6, 7];

export function stepOfField(name: string): StepNumber | null {
  for (const s of STEPS) if (STEP_FIELDS[s].includes(name)) return s;
  return null;
}

/** Champs dont l'erreur doit être revue quand on modifie un champ donné. */
export const RELATED_ERRORS: Record<string, readonly string[]> = {
  whatsappCountry: ['whatsapp'],
  whatsappNational: ['whatsapp'],
  profession: ['profession', 'professionOther'],
  representationInterest: [
    'representationInterest',
    'representationCountry',
    'representationCity',
    'representationMotivation',
    'representationExperience',
    'representationContribution',
  ],
};

export type ErrorMap = Partial<Record<string, FieldErrorCode>>;

const ERROR_CODES: readonly FieldErrorCode[] = [
  'required',
  'too_short',
  'too_long',
  'invalid_email',
  'invalid_phone',
  'invalid_country',
  'invalid_choice',
  'must_accept',
  'invalid_value',
];
export const asErrorCode = (code: string): FieldErrorCode =>
  (ERROR_CODES as readonly string[]).includes(code) ? (code as FieldErrorCode) : 'invalid_value';

/** Longueurs minimales/maximales du schéma, pour compléter les messages d'erreur. */
export const LIMITS: Record<string, { min?: number; max?: number }> = {
  fullName: { min: 2, max: 120 },
  email: { max: 254 },
  city: { min: 1, max: 100 },
  professionOther: { max: 100 },
  interestsOther: { max: 100 },
  motivationsOther: { max: 200 },
  objectiveDetails: { max: 1000 },
  twelveMonthGoal: { min: 10, max: 2000 },
  representationCountry: { max: 100 },
  representationCity: { max: 100 },
  representationMotivation: { max: 1500 },
  representationExperience: { max: 1500 },
  representationContribution: { max: 1500 },
};

/** Numéro saisi → texte à valider : E.164 si possible, sinon une valeur « presque » internationale. */
export function whatsappInput(countryCode: string, national: string): string {
  const raw = national.trim();
  if (!raw) return '';
  const country = isCountryCode(countryCode) ? (countryCode as CountryCode) : undefined;
  if (raw.startsWith('+')) return toE164(raw) ?? raw;
  if (raw.startsWith('00')) return toE164(`+${raw.slice(2)}`) ?? `+${raw.slice(2)}`;
  const e164 = toE164(raw, country);
  if (e164) return e164;
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  return `+${country ? callingCode(country) : ''}${digits}`;
}

const wantsToRepresent = (v: FormValues) =>
  (REPRESENTATION_POSITIVE as readonly string[]).includes(v.representationInterest);

/** Données envoyées à l'API (le schéma partagé les valide côté client et côté serveur). */
export function buildPayload(v: FormValues, locale: Locale, turnstileToken: string): Record<string, unknown> {
  const rep = wantsToRepresent(v);
  return {
    fullName: v.fullName,
    email: v.email,
    country: v.country,
    city: v.city,
    whatsapp: whatsappInput(v.whatsappCountry, v.whatsappNational),
    profession: v.profession,
    professionOther: v.profession === 'other' ? v.professionOther : undefined,
    interests: v.interests,
    interestsOther: v.interests.includes('other') ? v.interestsOther : undefined,
    motivations: v.motivations,
    motivationsOther: v.motivations.includes('other') ? v.motivationsOther : undefined,
    mainObjective: v.mainObjective,
    objectiveDetails: v.objectiveDetails,
    experienceLevel: v.experienceLevel,
    weeklyAvailability: v.weeklyAvailability,
    twelveMonthGoal: v.twelveMonthGoal,
    programs: v.programs,
    participationTypes: v.participationTypes,
    engagementLevel: v.engagementLevel,
    representationInterest: v.representationInterest,
    representationCountry: rep ? v.representationCountry : undefined,
    representationCity: rep ? v.representationCity : undefined,
    representationMotivation: rep ? v.representationMotivation : undefined,
    representationExperience: rep ? v.representationExperience : undefined,
    representationContribution: rep ? v.representationContribution : undefined,
    termsAccepted: v.termsAccepted,
    privacyAccepted: v.privacyAccepted,
    dataProcessingAccepted: v.dataProcessingAccepted,
    ageConfirmed: v.ageConfirmed,
    marketingConsent: v.marketingConsent,
    locale,
    turnstileToken,
  };
}

/** Réponses valides « de remplissage » : isolent les erreurs de l'étape validée. */
const STUB: Record<string, unknown> = {
  fullName: 'Aa Bb',
  email: 'a@b.co',
  country: 'CD',
  city: 'X',
  whatsapp: '+243970212187',
  profession: 'student',
  interests: ['reading'],
  motivations: ['confidence'],
  mainObjective: 'confidence',
  experienceLevel: 'beginner',
  weeklyAvailability: 'lt2',
  twelveMonthGoal: '0123456789',
  programs: ['personal_development'],
  participationTypes: ['learner'],
  engagementLevel: 'discover',
  representationInterest: 'no',
  termsAccepted: true,
  privacyAccepted: true,
  dataProcessingAccepted: true,
  ageConfirmed: true,
  marketingConsent: false,
  locale: 'fr',
  turnstileToken: 'stub',
};

/** Valide uniquement les champs d'une étape avec le schéma partagé ; renvoie des CODES d'erreur. */
export function validateStep(step: StepNumber, v: FormValues, locale: Locale, token: string | null): ErrorMap {
  const payload = buildPayload(v, locale, token ?? '');
  const input: Record<string, unknown> = { ...STUB };
  for (const key of STEP_FIELDS[step]) {
    if (key in payload) input[key] = payload[key];
  }
  const result = registrationSchema.safeParse(input);
  if (result.success) return {};
  const all = fieldErrors(result.error, input);
  const out: ErrorMap = {};
  for (const key of STEP_FIELDS[step]) {
    const code = all[key];
    if (code) out[key] = code;
  }
  return out;
}

/** Première étape en erreur (étapes 1 à 7), ou null si tout est valide. */
export function firstInvalidStep(
  v: FormValues,
  locale: Locale,
  token: string | null,
): { step: StepNumber; errors: ErrorMap } | null {
  for (const s of STEPS) {
    const errors = validateStep(s, v, locale, token);
    if (Object.keys(errors).length > 0) return { step: s, errors };
  }
  return null;
}

// ---------- Brouillon (sessionStorage) ----------

const DRAFT_KEY = 'yodina.registration.draft.v1';
const RESULT_KEY = 'yodina.registration.result.v1';

/** Jamais dans le brouillon : consentements et jeton Turnstile. */
const NOT_DRAFTED: ReadonlySet<string> = new Set([
  'termsAccepted',
  'privacyAccepted',
  'dataProcessingAccepted',
  'ageConfirmed',
  'marketingConsent',
]);

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export interface Draft {
  step: StepNumber;
  values: FormValues;
}

export function loadDraft(): Draft | null {
  const s = storage();
  const raw = s?.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const { step, values } = parsed as { step?: unknown; values?: unknown };
    if (typeof values !== 'object' || values === null) return null;
    const merged: Record<string, unknown> = { ...defaultValues };
    for (const [key, def] of Object.entries(defaultValues)) {
      if (NOT_DRAFTED.has(key)) continue;
      const saved = (values as Record<string, unknown>)[key];
      if (Array.isArray(def) ? Array.isArray(saved) : typeof saved === typeof def) merged[key] = saved;
    }
    const n = typeof step === 'number' && step >= 1 && step <= 7 ? (Math.floor(step) as StepNumber) : 1;
    return { step: n, values: merged as unknown as FormValues };
  } catch {
    return null;
  }
}

let lastSaved = '';
export function saveDraft(step: StepNumber, values: FormValues): void {
  const s = storage();
  if (!s) return;
  const safe: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(values)) if (!NOT_DRAFTED.has(k)) safe[k] = val;
  const json = JSON.stringify({ step, values: safe });
  if (json === lastSaved) return;
  lastSaved = json;
  try {
    s.setItem(DRAFT_KEY, json);
  } catch {
    /* stockage plein ou refusé : on continue sans brouillon */
  }
}

export function clearDraft(): void {
  lastSaved = '';
  try {
    storage()?.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

export type RegistrationResult =
  | { outcome: 'created'; memberCode: string; programs: string[] }
  | { outcome: 'duplicate' };

export function saveResult(result: RegistrationResult): void {
  try {
    storage()?.setItem(RESULT_KEY, JSON.stringify(result));
  } catch {
    /* ignore */
  }
}

export function loadResult(): RegistrationResult | null {
  try {
    const raw = storage()?.getItem(RESULT_KEY);
    if (!raw) return null;
    return parseResult(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function parseResult(value: unknown): RegistrationResult | null {
  if (typeof value !== 'object' || value === null) return null;
  const r = value as { outcome?: unknown; memberCode?: unknown; programs?: unknown };
  if (r.outcome === 'duplicate') return { outcome: 'duplicate' };
  if (r.outcome === 'created' && typeof r.memberCode === 'string') {
    const programs = Array.isArray(r.programs) ? r.programs.filter((p): p is string => typeof p === 'string') : [];
    return { outcome: 'created', memberCode: r.memberCode, programs };
  }
  return null;
}
