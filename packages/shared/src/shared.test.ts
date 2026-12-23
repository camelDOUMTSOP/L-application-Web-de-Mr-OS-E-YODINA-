import { describe, expect, it } from 'vitest';
import { fieldErrors, installmentAmounts, installmentState, registrationSchema, secondInstallmentDates, toE164 } from './index.js';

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

describe('mandat de représentant', () => {
  it('partage le prix en deux tranches sans perdre un centime', () => {
    expect(installmentAmounts(15000)).toEqual([7500, 7500]);
    expect(installmentAmounts(4999)).toEqual([2500, 2499]);
  });
  it('calcule l’échéance à deux mois, fin de mois comprise, puis sept jours', () => {
    expect(secondInstallmentDates('2026-12-31T10:00:00.000Z')).toEqual({ dueAt: '2027-02-28T10:00:00.000Z', graceEndsAt: '2027-03-07T10:00:00.000Z' });
    const at = (d: string) => installmentState('2026-12-31T10:00:00.000Z', null, new Date(d));
    expect([at('2027-02-28T09:00:00Z'), at('2027-03-01T00:00:00Z'), at('2027-03-08T00:00:00Z')]).toEqual(['waiting', 'grace', 'overdue']);
    expect(installmentState('2020-01-01T00:00:00.000Z', '2020-01-02T00:00:00.000Z', new Date())).toBe('complete');
  });
});
