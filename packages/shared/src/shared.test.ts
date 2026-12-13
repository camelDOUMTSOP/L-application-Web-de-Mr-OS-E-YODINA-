import { describe, expect, it } from 'vitest';
import { fieldErrors, registrationSchema, toE164 } from './index.js';

const valid = {
  fullName: 'Awa Diallo',
  email: ' Awa@Example.com ',
  country: 'cd',
  city: 'Beni',
  whatsapp: '+243 970 212 187',
  profession: 'student',
  interests: ['reading'],
  motivations: ['confidence'],
  mainObjective: 'confidence',
  experienceLevel: 'beginner',
  weeklyAvailability: 'h2_5',
  twelveMonthGoal: 'Apprendre à créer mon activité.',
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
  turnstileToken: 'tok',
};

describe('registrationSchema', () => {
  it('accepte une inscription valide et normalise', () => {
    const r = registrationSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.country).toBe('CD');
  });

  it('exige les champs de représentation si la réponse est positive', () => {
    const r = registrationSchema.safeParse({ ...valid, representationInterest: 'yes_city' });
    expect(r.success).toBe(false);
    if (!r.success) {
      const errs = fieldErrors(r.error, { ...valid, representationInterest: 'yes_city' });
      expect(errs.representationCity).toBe('required');
      expect(errs.representationContribution).toBe('required');
    }
  });

  it('exige la précision si profession = other', () => {
    const r = registrationSchema.safeParse({ ...valid, profession: 'other' });
    expect(r.success).toBe(false);
  });

  it('refuse un numéro invalide et un email invalide', () => {
    const input = { ...valid, whatsapp: '12', email: 'pas-un-email' };
    const r = registrationSchema.safeParse(input);
    expect(r.success).toBe(false);
    if (!r.success) {
      const errs = fieldErrors(r.error, input);
      expect(errs.whatsapp).toBe('invalid_phone');
      expect(errs.email).toBe('invalid_email');
    }
  });

  it('refuse sans consentement et sans programme', () => {
    const input = { ...valid, termsAccepted: false, programs: [] };
    const r = registrationSchema.safeParse(input);
    expect(r.success).toBe(false);
    if (!r.success) {
      const errs = fieldErrors(r.error, input);
      expect(errs.termsAccepted).toBe('must_accept');
      expect(errs.programs).toBe('required');
    }
  });
});

describe('toE164', () => {
  it('normalise un numéro international', () => {
    expect(toE164('+243 970 212 187')).toBe('+243970212187');
    expect(toE164('abc')).toBeNull();
  });
});
