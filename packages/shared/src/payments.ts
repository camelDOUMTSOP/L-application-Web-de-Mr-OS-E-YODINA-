import { z } from 'zod';
import type { RepresentativePayments } from './representative.js';

/** Offres payantes. L'adhésion et les accompagnements sont gratuits : ils n'apparaissent jamais ici. */
export const PAID_OFFERS = ['representative'] as const;
export const CURRENCIES = ['USD', 'CDF', 'XOF', 'XAF', 'EUR'] as const;
/** Statuts affichés (cahier §7.4) : en attente, réussi, échoué, annulé, remboursé. */
export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED'] as const;

export type PaidOffer = (typeof PAID_OFFERS)[number];
export type Currency = (typeof CURRENCIES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Montants en centièmes, quelle que soit la devise (« 25000.00 » → 2500000). */
export const MAX_AMOUNT_MINOR = 100_000_000_00;

export const offerUpdateSchema = z
  .object({
    amountMinor: z.number().int().min(1).max(MAX_AMOUNT_MINOR).nullable(),
    currency: z.enum(CURRENCIES).nullable(),
    enabled: z.boolean(),
  })
  .refine((v) => !v.enabled || (v.amountMinor !== null && v.currency !== null), {
    path: ['enabled'],
    message: 'price_required',
  });

export const refundSchema = z.object({
  amountMinor: z.number().int().min(1).max(MAX_AMOUNT_MINOR),
  reason: z.string().trim().min(3).max(300),
});

export const financeFiltersSchema = z.object({
  status: z.enum(PAYMENT_STATUSES).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
});

export interface FinanceFilters {
  status?: PaymentStatus;
  from?: string;
  to?: string;
}

export interface AdminOffer {
  code: PaidOffer;
  amountMinor: number | null;
  currency: Currency | null;
  enabled: boolean;
  updatedAt: string;
}

/** Montants d'une devise. Les devises ne sont jamais additionnées entre elles. */
export interface CurrencyTotals {
  currency: string;
  payments: number;
  chargedMinor: number;
  feeMinor: number;
  netMinor: number;
  refundedMinor: number;
}

export interface FinanceSummary {
  offers: AdminOffer[];
  /** Vrai seulement si les trois réglages SasPay (clé, adresse, secret de signature) sont présents. */
  providerReady: boolean;
  totals: CurrencyTotals[];
  counts: Record<PaymentStatus, number>;
  /** Suivi des deux tranches, les dossiers à relancer d'abord. */
  representatives: RepresentativePayments[];
  /** Notifications SasPay reçues mais non rapprochées d'une commande : à vérifier à la main. */
  notificationsToCheck: number;
}

export interface AdminTransaction {
  orderId: string;
  paymentId: string | null;
  memberId: string | null;
  memberName: string | null;
  offerCode: string;
  /** Tranche payée : 1 ou 2. */
  installment: number;
  status: PaymentStatus;
  currency: string;
  /** Prix de la commande. */
  amountMinor: number;
  /** Débité au client, frais compris (null tant que rien n'est payé). */
  chargedMinor: number | null;
  feeMinor: number | null;
  netMinor: number | null;
  refundedMinor: number | null;
  refundReason: string | null;
  country: string | null;
  network: string | null;
  transactionRef: string | null;
  receiptNumber: string | null;
  createdAt: string;
  paidAt: string | null;
}
