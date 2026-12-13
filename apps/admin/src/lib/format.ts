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
