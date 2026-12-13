import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@yodina/shared';
import { fr } from './locales/fr';
import { en } from './locales/en';
import type { Dict } from './types';

const dictionaries: Record<Locale, Dict> = { fr, en };

interface I18nValue {
  locale: Locale;
  dict: Dict;
}
const I18nContext = createContext<I18nValue>({ locale: DEFAULT_LOCALE, dict: fr });

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, dict: dictionaries[locale] }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Dictionnaire typé de la langue courante : `const d = useDict(); d.nav.home`. */
export const useDict = () => useContext(I18nContext).dict;
export const useLocale = () => useContext(I18nContext).locale;

/** Remplace {clé} dans un texte. */
export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

/** Chemin localisé : `path('fr', 'about')` → `/fr/about`. */
export const localePath = (locale: Locale, p = '') => `/${locale}${p ? `/${p.replace(/^\//, '')}` : ''}`;
