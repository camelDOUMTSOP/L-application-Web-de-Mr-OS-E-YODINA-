import { useEffect, useState } from 'react';
import { installmentAmounts, REPRESENTATIVE_TERMS, type Locale, type PublicOffer } from '@yodina/shared';
import { apiFetch } from './api';

/** « 150 USD » : le code de la devise évite toute confusion entre dollars. */
export const formatAmount = (minor: number, currency: string, locale: Locale) =>
  `${new Intl.NumberFormat(locale, { minimumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100)}\u00a0${currency}`;

/** Prix du mandat : valeur connue au pré-rendu, puis prix courant fixé dans l'administration. */
export function useRepresentativePrice() {
  const [offer, setOffer] = useState<PublicOffer | null>(null);
  useEffect(() => {
    let active = true;
    apiFetch<PublicOffer>('/api/offers/representative').then(
      (o) => active && setOffer(o),
      () => undefined, // le prix par défaut reste affiché
    );
    return () => {
      active = false;
    };
  }, []);
  const total = offer?.amountMinor ?? REPRESENTATIVE_TERMS.defaultAmountMinor;
  const currency = offer?.currency ?? REPRESENTATIVE_TERMS.defaultCurrency;
  const [first, second] = installmentAmounts(total);
  return { total, first, second, currency };
}
