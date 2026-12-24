import { Link } from 'react-router';
import { useDict, useLocale, localePath } from '../../i18n';
import { Logo } from '../ui/Logo';
import { ContactList } from './ContactList';

export function Footer() {
  const d = useDict();
  const locale = useLocale();
  const link = 'inline-flex min-h-11 items-center rounded-md text-white/85 underline-offset-4 hover:text-gold hover:underline';
  const heading = 'text-xs font-bold uppercase tracking-[0.18em] text-gold';
  const nav = d.layout.nav;
  return (
    <footer className="bg-navy-900 text-white" aria-label={d.layout.footer.ariaNav}>
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.2fr_0.8fr_1.3fr_0.9fr]">
        <div>
          <Logo variant="light" showMention />
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-white/80">{d.layout.footer.about}</p>
          <p className="mt-6 font-display text-lg italic leading-snug text-gold">
            {d.common.institutionalSlogan}
          </p>
        </div>

        <nav aria-label={d.layout.footer.exploreTitle}>
          <h2 className={heading}>{d.layout.footer.exploreTitle}</h2>
          <ul className="mt-3">
            {[
              { to: localePath(locale), label: nav.home },
              { to: localePath(locale, 'about'), label: nav.about },
              { to: localePath(locale, 'domains'), label: nav.domains },
              { to: localePath(locale, 'programs'), label: nav.programs },
              { to: localePath(locale, 'representative'), label: nav.representative },
              { to: `${localePath(locale)}#testimonials`, label: nav.testimonials },
              { to: localePath(locale, 'contact'), label: nav.contact },
              { to: localePath(locale, 'join'), label: d.layout.footer.join },
              { to: localePath(locale, 'member'), label: nav.member },
            ].map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className={link}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={heading}>{d.layout.footer.contactTitle}</h2>
          <ContactList tone="dark" className="mt-3 text-sm text-white/85" />
        </div>

        <nav aria-label={d.layout.footer.legalTitle}>
          <h2 className={heading}>{d.layout.footer.legalTitle}</h2>
          <ul className="mt-3">
            <li>
              <Link to={localePath(locale, 'privacy')} className={link}>
                {d.layout.footer.privacy}
              </Link>
            </li>
            <li>
              <Link to={localePath(locale, 'terms')} className={link}>
                {d.layout.footer.terms}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-white/65 sm:px-8">{d.layout.footer.copyright}</p>
      </div>
    </footer>
  );
}
