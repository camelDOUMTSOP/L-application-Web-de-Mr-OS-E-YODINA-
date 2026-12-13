import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@yodina/shared';
import { fr } from './locales/fr';
import { en } from './locales/en';
import type { Dict } from './types';

const dictionaries: Record<Locale, Dict> = { fr, en };
const STORAGE_KEY = 'yodina-admin-lang'; // préférence de langue uniquement (aucune donnée personnelle)

interface I18nValue {
  locale: Locale;
  dict: Dict;
  setLocale: (l: Locale) => void;
}
const I18nContext = createContext<I18nValue>({ locale: DEFAULT_LOCALE, dict: fr, setLocale: () => {} });

function initialLocale(): Locale {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v && (LOCALES as readonly string[]).includes(v)) return v as Locale;
  } catch {
    /* stockage indisponible */
  }
  return DEFAULT_LOCALE;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignoré */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const value = useMemo(() => ({ locale, dict: dictionaries[locale], setLocale }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useDict = () => useContext(I18nContext).dict;
export const useLocale = () => useContext(I18nContext).locale;
export const useSetLocale = () => useContext(I18nContext).setLocale;

/** Remplace {clé} dans un texte. */
export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

/** Libellé d'un code ; retombe sur le code brut s'il est inconnu. */
export function label(map: Record<string, string>, code: string | null | undefined): string {
  if (!code) return '';
  return map[code] ?? code;
}
