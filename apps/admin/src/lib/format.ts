import type { Locale } from '@yodina/shared';

export function formatDate(iso: string | null | undefined, locale: Locale, withTime = false): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(d);
}

const displayNames = new Map<string, Intl.DisplayNames>();
export function countryName(code: string | null | undefined, locale: Locale): string {
  if (!code) return '';
  try {
    let dn = displayNames.get(locale);
    if (!dn) {
      dn = new Intl.DisplayNames([locale], { type: 'region' });
      displayNames.set(locale, dn);
    }
    return dn.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export const todayStamp = () => new Date().toISOString().slice(0, 10);

export const waLink = (number: string) => `https://wa.me/${number.replace(/\D/g, '')}`;

/** Montant en centièmes → texte localisé avec sa devise. */
export const formatMoney = (minor: number, currency: string, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: minor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(minor / 100);

/** Saisie (« 25 000 », « 49,90 ») → centièmes, ou null si le montant est invalide ou nul. */
export function parseMoney(input: string): number | null {
  const m = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(input.replace(/\s/g, ''));
  if (!m) return null;
  const minor = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
  return minor > 0 ? minor : null;
}
