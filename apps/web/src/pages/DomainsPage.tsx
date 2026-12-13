import { ArrowRight, BookOpen, Briefcase, Cpu, Flag, HeartHandshake, Sprout } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { ButtonLink } from '../components/ui/Button';
import { CheckList } from '../components/ui/CheckList';
import { Container } from '../components/ui/Container';
import { IconBadge } from '../components/ui/IconBadge';
import { PageHero } from '../components/ui/PageHero';
import { localePath, useDict, useLocale } from '../i18n';

const icons = [Sprout, Briefcase, Cpu, HeartHandshake, Flag, BookOpen];

export function DomainsPage() {
  const d = useDict();
  const locale = useLocale();
  const p = d.domains;
  return (
    <PageShell>
      <PageHero eyebrow={p.hero.eyebrow} title={p.hero.title} lead={p.hero.lead} />

      <nav aria-label={p.indexLabel} className="border-b border-line bg-white">
        <Container>
          <ul className="flex gap-1 overflow-x-auto py-2 text-sm font-semibold [scrollbar-width:thin]">
            {p.items.map((it, i) => (
              <li key={it.id} className="shrink-0">
                <a
                  href={`#${it.id}`}
                  className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 text-navy hover:bg-navy-50"
                >
                  <span className="text-gold-600" aria-hidden="true">
                    {i + 1}
                  </span>
                  {it.short}
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </nav>

      <div className="bg-mist py-14 sm:py-20">
        <Container className="space-y-8">
          {p.items.map((it, i) => (
            <article
              key={it.id}
              id={it.id}
              aria-labelledby={`${it.id}-title`}
              className="scroll-mt-28 overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card"
            >
              <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
                <div className="hero-bg p-8 text-white sm:p-10">
                  <div className="flex items-center gap-4">
                    <IconBadge icon={icons[i] ?? Sprout} className="bg-white/10 text-gold" />
                    <p className="font-display text-5xl font-semibold leading-none text-gold/90" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </p>
                  </div>
                  <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-gold">
                    {p.objectiveLabel} {i + 1}
                  </p>
                  <h2 id={`${it.id}-title`} className="mt-2 text-2xl font-semibold leading-snug text-white sm:text-3xl">
                    {it.title}
                  </h2>
                  <p className="mt-4 leading-relaxed text-white/85">{it.intro}</p>
                </div>
                <div className="p-8 sm:p-10">
                  <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-sky-700">
                    {p.actionsLabel}
                  </h3>
                  <CheckList items={it.actions} className="mt-4 text-ink" />
                  <div className="mt-8 rounded-2xl bg-gold-100 p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-navy">{p.ambitionLabel}</p>
                    <p className="mt-1 font-display text-lg font-medium leading-snug text-navy">{it.ambition}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </Container>
      </div>

      <CtaBand id="domains-cta" title={p.cta.title} text={p.cta.text}>
        <ButtonLink to={localePath(locale, 'join')} variant="gold" size="lg" className="uppercase tracking-wide">
          {p.cta.primary}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </ButtonLink>
        <ButtonLink to={localePath(locale, 'programs')} variant="onDark" size="lg">
          {p.cta.secondary}
        </ButtonLink>
      </CtaBand>
    </PageShell>
  );
}
