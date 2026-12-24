import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { LayoutDashboard, Users, Mail, Quote, Wallet, GraduationCap, MessagesSquare, BadgeCheck, ScrollText, Menu, X, ShieldCheck } from 'lucide-react';
import { LOCALES, type Locale } from '@yodina/shared';
import { format, label, useDict, useLocale, useSetLocale } from '../i18n';
import { useSession } from '../session';

function LangSwitch() {
  const d = useDict();
  const locale = useLocale();
  const setLocale = useSetLocale();
  return (
    <div role="group" aria-label={d.common.language} className="flex gap-1">
      {LOCALES.map((l: Locale) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          data-testid={`lang-${l}`}
          className={`min-h-11 min-w-11 rounded-lg px-3 text-sm font-semibold uppercase ${
            locale === l ? 'bg-gold text-navy-900' : 'text-navy-100 hover:bg-white/10'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const d = useDict();
  const { me, unread, isOwner, canWrite } = useSession();
  const items = [
    { to: '/', end: true, icon: LayoutDashboard, text: d.nav.dashboard, id: 'dashboard' },
    { to: '/members', end: false, icon: Users, text: d.nav.members, id: 'members' },
    { to: '/messages', end: false, icon: Mail, text: d.nav.messages, id: 'messages' },
    { to: '/testimonials', end: false, icon: Quote, text: d.nav.testimonials, id: 'testimonials' },
    { to: '/contents', end: false, icon: GraduationCap, text: d.nav.contents, id: 'contents' },
    ...(canWrite
      ? [
          { to: '/community', end: false, icon: MessagesSquare, text: d.nav.community, id: 'community' },
          { to: '/representatives', end: false, icon: BadgeCheck, text: d.nav.representatives, id: 'representatives' },
          { to: '/finance', end: false, icon: Wallet, text: d.nav.finance, id: 'finance' },
        ]
      : []),
    ...(isOwner ? [{ to: '/audit', end: false, icon: ScrollText, text: d.nav.audit, id: 'audit' }] : []),
  ];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="grid size-10 place-items-center rounded-lg bg-gold text-navy-900">
          <ShieldCheck className="size-6" aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-lg font-semibold leading-tight text-white">{d.app.name}</p>
          <p className="text-xs text-navy-100">{d.app.subtitle}</p>
        </div>
      </div>
      <nav aria-label={d.nav.label} className="flex-1 px-3">
        <ul className="space-y-1">
          {items.map(({ to, end, icon: Icon, text, id }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                data-testid={`nav-${id}`}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                    isActive ? 'bg-white/15 text-white ring-1 ring-gold/60' : 'text-navy-100 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="flex-1">{text}</span>
                {id === 'messages' && unread > 0 && (
                  <span
                    className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-navy-900"
                    data-testid="unread-badge"
                    aria-label={format(d.nav.unread, { count: unread })}
                  >
                    {unread}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="space-y-3 border-t border-white/15 px-5 py-4">
        <div data-testid="admin-identity">
          <p className="text-xs text-navy-100">{d.user.signedInAs}</p>
          <p className="truncate text-sm font-semibold text-white">{me?.displayName ?? d.user.unnamed}</p>
          <p className="truncate text-xs text-navy-100">{me?.email}</p>
          <p className="mt-1 inline-block rounded bg-white/10 px-2 py-0.5 text-xs font-semibold text-gold" data-testid="admin-role">
            {label(d.roles, me?.role)}
          </p>
        </div>
        <LangSwitch />
      </div>
    </div>
  );
}

export default function Layout() {
  const d = useDict();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(false);
    main.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#contenu"
        className="sr-only z-50 rounded bg-gold px-4 py-2 font-semibold text-navy-900 focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
      >
        {d.app.skip}
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-navy-900 lg:block" data-testid="sidebar">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-4 py-2 lg:hidden">
        <span className="font-display text-lg font-semibold text-white">
          {d.app.name} <span className="text-sm font-normal text-navy-100">{d.app.subtitle}</span>
        </span>
        <button
          ref={menuBtn}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="tiroir"
          aria-label={d.common.openMenu}
          data-testid="menu-open"
          className="grid size-11 place-items-center rounded-lg text-white hover:bg-white/10"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" data-testid="drawer">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <div id="tiroir" role="dialog" aria-modal="true" aria-label={d.nav.label} className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy-900 shadow-xl">
            <button
              ref={closeBtn}
              type="button"
              onClick={() => {
                setOpen(false);
                menuBtn.current?.focus();
              }}
              aria-label={d.common.closeMenu}
              className="absolute right-2 top-2 grid size-11 place-items-center rounded-lg text-white hover:bg-white/10"
            >
              <X className="size-6" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main id="contenu" ref={main} tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}
