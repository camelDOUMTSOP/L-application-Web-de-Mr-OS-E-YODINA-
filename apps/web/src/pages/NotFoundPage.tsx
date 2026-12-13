import { Link } from 'react-router';
import { PageShell } from '../components/layout/PageShell';
import { buttonClass } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { localePath, useDict, useLocale } from '../i18n';

export function NotFoundPage() {
  const d = useDict();
  const locale = useLocale();
  const n = d.common.notFound;
  const links = [
    { to: localePath(locale, 'about'), label: d.layout.nav.about },
    { to: localePath(locale, 'domains'), label: d.layout.nav.domains },
    { to: localePath(locale, 'programs'), label: d.layout.nav.programs },
    { to: localePath(locale, 'contact'), label: d.layout.nav.contact },
  ];
  return (
    <PageShell>
      <Container className="py-20 text-center sm:py-28">
        <p className="font-display text-7xl font-semibold text-gold-600 sm:text-8xl" aria-hidden="true">
          404
        </p>
        <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">{n.title}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-ink-soft">{n.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to={localePath(locale)} className={buttonClass('primary', 'lg')}>
            {d.common.backHome}
          </Link>
          <Link to={localePath(locale, 'join')} className={buttonClass('outline', 'lg')}>
            {d.common.joinCta}
          </Link>
        </div>
        <nav aria-label={n.linksLabel} className="mt-10">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-soft">{n.linksLabel}</p>
          <ul className="mt-2 flex flex-wrap justify-center gap-x-2">
            {links.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-navy underline underline-offset-4 hover:text-sky-700"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </PageShell>
  );
}
