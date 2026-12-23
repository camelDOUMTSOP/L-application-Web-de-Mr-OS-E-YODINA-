import { z } from 'zod';
import { LOCALES } from './options.js';

/** Conditions du mandat de représentant officiel, fixées par YODINA. Le prix total est modifiable dans l'administration. */
export const REPRESENTATIVE_TERMS = {
  defaultAmountMinor: 15_000,
  defaultCurrency: 'USD',
  mandateYears: 5,
  secondInstallmentMonths: 2,
  graceDays: 7,
  refundHours: 48,
} as const;

/** Prix total → deux tranches (le centime impair va dans la première). */
export function installmentAmounts(totalMinor: number): [number, number] {
  const second = Math.floor(totalMinor / 2);
  return [totalMinor - second, second];
}

/** Date limite de la 2e tranche, puis fin du délai supplémentaire. Fin de mois respectée (31 déc. + 2 mois = 28/29 fév.). */
export function secondInstallmentDates(firstPaidAt: string): { dueAt: string; graceEndsAt: string } {
  const due = new Date(firstPaidAt);
  const day = due.getUTCDate();
  due.setUTCDate(1);
  due.setUTCMonth(due.getUTCMonth() + REPRESENTATIVE_TERMS.secondInstallmentMonths);
  const lastDay = new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth() + 1, 0)).getUTCDate();
  due.setUTCDate(Math.min(day, lastDay));
  const grace = new Date(due);
  grace.setUTCDate(grace.getUTCDate() + REPRESENTATIVE_TERMS.graceDays);
  return { dueAt: due.toISOString(), graceEndsAt: grace.toISOString() };
}

export const INSTALLMENT_STATES = ['complete', 'waiting', 'grace', 'overdue'] as const;
export type InstallmentState = (typeof INSTALLMENT_STATES)[number];

export function installmentState(firstPaidAt: string, secondPaidAt: string | null, now: Date): InstallmentState {
  if (secondPaidAt) return 'complete';
  const { dueAt, graceEndsAt } = secondInstallmentDates(firstPaidAt);
  if (now <= new Date(dueAt)) return 'waiting';
  return now <= new Date(graceEndsAt) ? 'grace' : 'overdue';
}

/** Réponse publique : aucun renseignement personnel. */
export interface PublicOffer {
  amountMinor: number | null;
  currency: string | null;
  /** Vrai seulement si le paiement est ouvert par YODINA ET relié au prestataire. */
  open: boolean;
}

export interface RepresentativePayments {
  memberId: string;
  memberName: string;
  firstPaidAt: string;
  secondPaidAt: string | null;
  dueAt: string;
  graceEndsAt: string;
  state: InstallmentState;
}

/** Lien personnel envoyé au candidat accepté. */
export const paymentTokenSchema = z.object({ token: z.string().min(20).max(128) });
export const checkoutSchema = paymentTokenSchema.extend({
  locale: z.enum(LOCALES),
  termsAccepted: z.literal(true),
});

/**
 * paid = réglée · due = à payer maintenant · later = après la 1re tranche ·
 * review = argent signalé par SasPay mais à vérifier par YODINA · expired = délai de la 2e tranche dépassé
 */
export type InstallmentStatus = 'paid' | 'due' | 'later' | 'review' | 'expired';

export interface PaymentPageState {
  memberCode: string;
  /** Vrai si le paiement est ouvert par YODINA et relié à SasPay. */
  open: boolean;
  currency: string;
  totalMinor: number;
  installments: {
    number: 1 | 2;
    amountMinor: number;
    status: InstallmentStatus;
    paidAt: string | null;
    receiptNumber: string | null;
    dueAt: string | null;
  }[];
}

export interface PaymentLinkResponse {
  url: string;
  /** Faux si un e-mail identique vient déjà de partir. */
  emailQueued: boolean;
}
