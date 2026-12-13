import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Menu, X } from 'lucide-react';
import { useDict, useLocale, localePath } from '../../i18n';
import { SITE } from '../../config/site';
import { buttonClass } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { LanguageSwitch } from './LanguageSwitch';
import { ContactList } from './ContactList';

const linkBase =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2.5 text-[0.95rem] font-semibold transition-colors';

export function Header() {
  const d = useDict();
  const locale = useLocale();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const items = [
    { to: localePath(locale), label: d.layout.nav.home, end: true },
    { to: localePath(locale, 'about'), label: d.layout.nav.about },
    { to: localePath(locale, 'domains'), label: d.layout.nav.domains },
    { to: localePath(locale, 'programs'), label: d.layout.nav.programs },
    { to: `${localePath(locale)}#testimonials`, label: d.layout.nav.testimonials, hash: true },
    { to: localePath(locale, 'contact'), label: d.layout.nav.contact },
  ];

  // Ferme le menu à chaque navigation.
  useEffect(() => setOpen(false), [pathname]);

  // Échap ferme le menu et rend le focus au bouton ; Tab reste dans le menu (cycle).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = [
        buttonRef.current,
        ...panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ].filter((el): el is HTMLElement => !!el);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector<HTMLElement>('a[href]')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const desktopLink = ({ isActive }: { isActive: boolean }) =>
    `${linkBase} ${isActive ? 'text-navy underline decoration-gold decoration-[3px] underline-offset-[10px]' : 'text-ink hover:text-sky-700'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="hidden bg-navy-900 text-[0.8rem] text-white/85 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-8 py-1.5">
          <p>{SITE.address}</p>
          <ul aria-label={d.layout.topbar.label} className="flex items-center gap-5">
            {SITE.phones.map((p) => (
              <li key={p.tel}>
                <a
                  href={p.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-8 items-center gap-1.5 font-medium text-white hover:text-gold"
                >
                  <span className="text-gold">{d.layout.topbar.whatsapp}</span>
                  <span className="tabular-nums">{p.display}</span>
                  <span className="sr-only">{d.layout.contacts.opensNewTab}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
        <Link
          to={localePath(locale)}
          aria-label={d.layout.homeLink}
          className="-ml-1 inline-flex min-h-11 items-center rounded-md px-1"
        >
          <Logo />
        </Link>

        <nav aria-label={d.layout.primaryNav} className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {items.map((it) => (
              <li key={it.to}>
                {it.hash ? (
                  <Link to={it.to} className={`${linkBase} text-ink hover:text-sky-700`}>
                    {it.label}
                  </Link>
                ) : (
                  <NavLink to={it.to} end={it.end} className={desktopLink}>
                    {it.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:block">
            <LanguageSwitch />
          </div>
          <Link
            to={localePath(locale, 'join')}
            className={`${buttonClass('primary', 'md')} max-sm:hidden whitespace-nowrap`}
          >
            {d.common.joinCta}
          </Link>
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-navy/20 text-navy hover:bg-navy-50 xl:hidden"
          >
            {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
            <span className="sr-only">{open ? d.layout.menuClose : d.layout.menuOpen}</span>
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        ref={panelRef}
        hidden={!open}
        className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-white shadow-xl xl:hidden"
      >
        <nav aria-label={d.layout.mobileNav} className="mx-auto max-w-6xl px-5 py-4 sm:px-8">
          <ul className="grid gap-1">
            {items.map((it) => (
              <li key={it.to}>
                <Link
                  to={it.to}
                  className="flex min-h-12 items-center rounded-lg px-3 text-lg font-semibold text-navy hover:bg-navy-50"
                >
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 sm:hidden">
            <Link to={localePath(locale, 'join')} className={`${buttonClass('primary', 'lg')} flex-1 uppercase tracking-wide`}>
              {d.common.joinCta}
            </Link>
            <LanguageSwitch />
          </div>
          <div className="mt-4 border-t border-line pt-3 text-sm text-ink-soft">
            <ContactList tone="light" />
          </div>
        </nav>
      </div>
    </header>
  );
}
