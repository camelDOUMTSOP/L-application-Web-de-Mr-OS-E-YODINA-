import { ArrowRight, Briefcase, Compass, Cpu, GraduationCap, Globe, Laptop, Lightbulb, TrendingUp, Users } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { HeroArt } from '../components/sections/HeroArt';
import { CommunityMembers } from '../components/sections/CommunityMembers';
import { Testimonials } from '../components/sections/Testimonials';
import { ButtonLink } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { IconBadge } from '../components/ui/IconBadge';
import { Section, SectionHeading } from '../components/ui/Section';
import { localePath, useDict, useLocale } from '../i18n';
import { Check } from 'lucide-react';

const whyIcons = [TrendingUp, Lightbulb, Laptop, Users, GraduationCap, Globe];
const programIcons = [Compass, Briefcase, Cpu];

export function HomePage() {
  const d = useDict();
  const locale = useLocale();
  const h = d.home;

  return (
    <PageShell>
      <section className="hero-bg text-white" aria-labelledby="hero-title">
        <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:py-24">
          <div>
            <p className="rise-in mb-5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              {h.hero.eyebrow}
            </p>
            <h1
              id="hero-title"
              className="rise-in rise-in-2 text-[2.35rem] font-semibold uppercase leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]"
            >
              {h.hero.title}
            </h1>
            <span className="gold-rule mt-6" aria-hidden="true" />
            <p className="rise-in rise-in-3 mt-6 max-w-xl text-lg leading-relaxed text-white sm:text-xl">
              {h.hero.lead1}
            </p>
            <p className="rise-in rise-in-3 mt-4 max-w-xl leading-relaxed text-white/80">{h.hero.lead2}</p>
            <div className="rise-in rise-in-3 mt-9 flex flex-wrap gap-4">
              <ButtonLink to={localePath(locale, 'join')} variant="gold" size="lg" className="uppercase tracking-wide">
                {h.hero.primary}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </ButtonLink>
              <a
                href={`#${h.community.id}`}
                className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-white/70 px-7 py-3.5 text-base font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white hover:text-navy"
              >
                {h.hero.secondary}
              </a>
            </div>
            <p className="mt-10 font-display text-xl italic text-gold">{h.hero.slogan}</p>
          </div>
          <div className="mx-auto w-full max-w-sm sm:max-w-md lg:max-w-none">
            <HeroArt className="h-auto w-full" />
          </div>
        </Container>

        <div className="border-t border-white/10 bg-navy-900/40">
          <Container>
            <ul
              aria-label={h.assurances.label}
              className="grid gap-x-6 gap-y-1 py-4 text-sm font-medium text-white/90 sm:grid-cols-2 lg:grid-cols-4"
            >
              {h.assurances.items.map((it) => (
                <li key={it} className="flex min-h-9 items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-gold" strokeWidth={3} aria-hidden="true" />
                  {it}
                </li>
              ))}
            </ul>
          </Container>
        </div>
      </section>

      <Section id={h.community.id} tone="white" labelledBy="community-title">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
          <SectionHeading id="community-title" eyebrow={h.community.eyebrow} title={h.community.title} />
          <div>
            <p className="text-lg leading-relaxed text-ink-soft">{h.community.text}</p>
            <ButtonLink to={localePath(locale, 'about')} variant="outline" className="mt-7">
              {h.community.more}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Section tone="mist" labelledBy="why-title">
        <SectionHeading
          id="why-title"
          eyebrow={h.why.eyebrow}
          title={h.why.title}
          lead={h.why.lead}
          align="center"
        />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {h.why.items.map((it, i) => (
            <li
              key={it.title}
              className="card-lift rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-card"
            >
              <IconBadge icon={whyIcons[i] ?? Globe} tone={i % 3 === 0 ? 'navy' : i % 3 === 1 ? 'sky' : 'gold'} />
              <h3 className="mt-5 text-xl font-semibold">{it.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{it.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="white" labelledBy="programs-title">
        <SectionHeading
          id="programs-title"
          eyebrow={h.programs.eyebrow}
          title={h.programs.title}
          lead={h.programs.lead}
          align="center"
        />
        <ul className="mt-12 grid gap-6 lg:grid-cols-3">
          {h.programs.items.map((p, i) => (
            <li
              key={p.id}
              className="card-lift group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card"
            >
              <div className="hero-bg flex items-center justify-between px-7 py-6">
                <IconBadge icon={programIcons[i] ?? Compass} tone="onDark" />
                <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy-900">
                  {d.common.free}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-7">
                <h3 className="text-2xl font-semibold">{p.title}</h3>
                <p className="mt-3 flex-1 leading-relaxed text-ink-soft">{p.text}</p>
                <ButtonLink
                  to={`${localePath(locale, 'programs')}#${p.id}`}
                  variant="outline"
                  className="mt-6 self-start"
                >
                  {d.common.learnMore}
                  <span className="sr-only"> — {p.title}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <CommunityMembers />
      <Testimonials />

      <CtaBand id="final-title" title={h.final.title} text={h.final.text} note={h.final.note}>
        <ButtonLink to={localePath(locale, 'join')} variant="gold" size="lg" className="uppercase tracking-wide">
          {h.final.cta}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </ButtonLink>
      </CtaBand>
    </PageShell>
  );
}
