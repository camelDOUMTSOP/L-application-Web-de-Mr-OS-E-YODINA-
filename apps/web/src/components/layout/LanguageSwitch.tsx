import { Link, useLocation } from 'react-router';
import { LOCALES, type Locale } from '@yodina/shared';
import { useDict, useLocale } from '../../i18n';

/** Même page dans l'autre langue : /fr/about → /en/about (conserve la recherche et l'ancre). */
function switchedPath(pathname: string, target: Locale): string {
  const [, ...rest] = pathname.split('/').filter(Boolean);
  return `/${target}${rest.length ? `/${rest.join('/')}` : ''}`;
}

export function LanguageSwitch({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const locale = useLocale();
  const d = useDict();
  const { pathname, search, hash } = useLocation();
  const dark = tone === 'dark';
  return (
    <div
      role="group"
      aria-label={d.layout.languageGroup}
      className={`inline-flex items-center rounded-full border p-0.5 text-sm font-bold ${dark ? 'border-white/30' : 'border-navy/20'}`}
    >
      {LOCALES.map((l) => {
        const base = 'inline-flex min-h-10 min-w-11 items-center justify-center rounded-full px-3';
        if (l === locale) {
          return (
            <span
              key={l}
              lang={l}
              aria-current="true"
              className={`${base} ${dark ? 'bg-white text-navy' : 'bg-navy text-white'}`}
            >
              <span aria-hidden="true">{l.toUpperCase()}</span>
              <span className="sr-only">{d.layout.currentLanguage[l]}</span>
            </span>
          );
        }
        return (
          <Link
            key={l}
            to={`${switchedPath(pathname, l)}${search}${hash}`}
            hrefLang={l}
            lang={l}
            aria-label={`${l.toUpperCase()} — ${d.layout.switchTo[l]}`}
            className={`${base} ${dark ? 'text-white hover:bg-white/15' : 'text-navy hover:bg-navy-50'}`}
          >
            {l.toUpperCase()}
          </Link>
        );
      })}
    </div>
  );
}
