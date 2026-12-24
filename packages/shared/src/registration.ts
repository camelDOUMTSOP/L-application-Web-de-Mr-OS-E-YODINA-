import { z } from 'zod';
import {
  EXPERIENCE_LEVELS,
  ENGAGEMENT_LEVELS,
  INTERESTS,
  LOCALES,
  MAIN_OBJECTIVES,
  MOTIVATIONS,
  PARTICIPATION_TYPES,
  PROFESSIONS,
  PROGRAMS,
  REPRESENTATION_INTERESTS,
  REPRESENTATION_POSITIVE,
  WEEKLY_AVAILABILITIES,
} from './options.js';
import { isCountryCode, toE164 } from './phone.js';

/** Supprime les caractères de contrôle et normalise les espaces. */
export const clean = (s: string) =>
  // eslint-disable-next-line no-control-regex
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

export const text = (min: number, max: number) =>
  z.string().transform(clean).pipe(z.string().min(min).max(max));
export const optionalText = (max: number) =>
  z
    .string()
    .max(max * 2)
    .transform(clean)
    .pipe(z.string().max(max))
    .optional()
    .transform((v) => (v ? v : undefined));

export const country = z.string().refine((v) => isCountryCode(v.toUpperCase()), 'invalid_country').transform((v) => v.toUpperCase());

export const stringList = <T extends readonly [string, ...string[]]>(values: T) =>
  z.array(z.enum(values)).min(1).max(values.length);

/**
 * Données de l'inscription. Les messages d'erreur sont des CODES (ex. "required",
 * "too_short") traduits par l'interface — jamais du texte dans une langue précise.
 */
export const registrationSchema = z
  .object({
    // Étape 1
    fullName: text(2, 120),
    email: z.string().transform(clean).pipe(z.email().max(254)),
    country,
    city: text(1, 100),
    /** Numéro WhatsApp au format international (ex. +243970212187). */
    whatsapp: z.string().transform(clean).refine((v) => toE164(v) !== null, 'invalid_phone'),
    // Étape 2
    profession: z.enum(PROFESSIONS),
    professionOther: optionalText(100),
    // Étape 3
    interests: stringList(INTERESTS),
    interestsOther: optionalText(100),
    // Étape 4
    motivations: stringList(MOTIVATIONS),
    motivationsOther: optionalText(200),
    mainObjective: z.enum(MAIN_OBJECTIVES),
    objectiveDetails: optionalText(1000),
    experienceLevel: z.enum(EXPERIENCE_LEVELS),
    weeklyAvailability: z.enum(WEEKLY_AVAILABILITIES),
    twelveMonthGoal: text(10, 2000),
    // Étape 5
    programs: stringList(PROGRAMS),
    // Étape 6
    participationTypes: stringList(PARTICIPATION_TYPES),
    engagementLevel: z.enum(ENGAGEMENT_LEVELS),
    representationInterest: z.enum(REPRESENTATION_INTERESTS),
    representationCountry: optionalText(100),
    representationCity: optionalText(100),
    representationMotivation: optionalText(1500),
    representationExperience: optionalText(1500),
    representationContribution: optionalText(1500),
    // Étape 7 — consentements
    termsAccepted: z.literal(true),
    privacyAccepted: z.literal(true),
    dataProcessingAccepted: z.literal(true),
    ageConfirmed: z.literal(true),
    marketingConsent: z.boolean().default(false),
    // Contexte
    locale: z.enum(LOCALES),
    turnstileToken: z.string().min(1).max(4096),
  })
  .superRefine((v, ctx) => {
    const required = (path: keyof typeof v, cond: boolean) => {
      if (cond && !v[path]) ctx.addIssue({ code: 'custom', path: [path], message: 'required' });
    };
    required('professionOther', v.profession === 'other');
    const wantsToRepresent = (REPRESENTATION_POSITIVE as readonly string[]).includes(
      v.representationInterest,
    );
    required('representationCountry', wantsToRepresent);
    required('representationCity', wantsToRepresent);
    required('representationMotivation', wantsToRepresent);
    required('representationExperience', wantsToRepresent);
    required('representationContribution', wantsToRepresent);
  });

export type RegistrationInput = z.input<typeof registrationSchema>;
export type RegistrationData = z.output<typeof registrationSchema>;

/** Schéma sans jeton Turnstile ni locale, utile pour le formulaire côté client. */
export const registrationDraftKeys = [
  'fullName', 'email', 'country', 'city', 'whatsapp', 'profession', 'professionOther',
  'interests', 'interestsOther', 'motivations', 'motivationsOther', 'mainObjective',
  'objectiveDetails', 'experienceLevel', 'weeklyAvailability', 'twelveMonthGoal', 'programs',
  'participationTypes', 'engagementLevel', 'representationInterest', 'representationCountry',
  'representationCity', 'representationMotivation', 'representationExperience',
  'representationContribution',
] as const;

export const contactSchema = z.object({
  name: text(2, 120),
  email: z.string().transform(clean).pipe(z.email().max(254)),
  subject: text(3, 150),
  message: text(10, 3000),
  locale: z.enum(LOCALES),
  turnstileToken: z.string().min(1).max(4096),
});
export type ContactData = z.output<typeof contactSchema>;

export const marketingTokenSchema = z.object({ token: z.string().min(20).max(128) });
