import { useMemo } from 'react';
import { COUNTRY_CODES, callingCode, type CountryCode } from '@yodina/shared';
import { useLocale } from '../../i18n';
import { normalizeSearch, type ComboOption } from '../../components/forms/Combobox';

export interface CountryItem {
  code: CountryCode;
  name: string;
  dial: string;
}

/** Tous les pays, noms localisés (Intl.DisplayNames), triés par nom. */
export function buildCountries(locale: string): CountryItem[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: 'region' });
  } catch {
    names = null;
  }
  return COUNTRY_CODES.map((code) => ({
    code,
    name: names?.of(code) ?? code,
    dial: callingCode(code),
  })).sort((a, b) => a.name.localeCompare(b.name, locale));
}

export function useCountries() {
  const locale = useLocale();
  return useMemo(() => {
    const items = buildCountries(locale);
    const byCode = new Map(items.map((c) => [c.code as string, c]));
    const countryOptions: ComboOption[] = items.map((c) => ({
      value: c.code,
      label: c.name,
      search: normalizeSearch(`${c.name} ${c.code}`),
    }));
    const dialOptions: ComboOption[] = items.map((c) => ({
      value: c.code,
      label: c.name,
      search: normalizeSearch(`${c.name} +${c.dial} ${c.dial} ${c.code}`),
    }));
    return { items, byCode, countryOptions, dialOptions };
  }, [locale]);
}
