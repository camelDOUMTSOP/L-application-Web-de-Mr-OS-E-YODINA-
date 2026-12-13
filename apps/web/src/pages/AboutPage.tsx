import { ArrowRight, BookOpen, Flag, Handshake, HeartHandshake, Lightbulb, ShieldCheck, Target } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { ButtonLink } from '../components/ui/Button';
import { IconBadge } from '../components/ui/IconBadge';
import { PageHero } from '../components/ui/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import { localePath, useDict, useLocale } from '../i18n';

const valueIcons = [HeartHandshake, BookOpen, Target, Lightbulb, ShieldCheck, Flag, Handshake];

export function AboutPage() {
  const d = useDict();
  const locale = useLocale();
  const a = d.about;
  return (
    <PageShell>
      <PageHero eyebrow={a.hero.eyebrow} title={a.hero.title} lead={a.hero.lead} />

      <Section labelledBy="about-intro">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading id="about-intro" title={a.intro.title} />
          <div className="space-y-5 text-lg leading-relaxed text-ink-soft">
            {a.intro.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </Section>

      <Section tone="mist" labelledBy="about-mission">
        <div className="grid gap-6 lg:grid-cols-2">
          <article
            aria-labelledby="about-mission"
            className="rounded-[var(--radius-card)] bg-navy p-8 text-white shadow-card sm:p-10"
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{a.mission.eyebrow}</p>
            <h2 id="about-mission" className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
              {a.mission.title}
            </h2>
            <span className="gold-rule mt-4" aria-hidden="true" />
            <p className="mt-5 text-lg leading-relaxed text-white/90">{a.mission.text}</p>
          </article>
          <article
            aria-labelledby="about-vision"
            className="rounded-[var(--radius-card)] border border-line bg-white p-8 shadow-card sm:p-10"
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">{a.vision.eyebrow}</p>
            <h2 id="about-vision" className="mt-3 text-2xl font-semibold sm:text-3xl">
              {a.vision.title}
            </h2>
            <span className="gold-rule mt-4" aria-hidden="true" />
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">{a.vision.text}</p>
          </article>
        </div>
      </Section>

      <Section labelledBy="about-values">
        <SectionHeading
          id="about-values"
          eyebrow={a.values.eyebrow}
          title={a.values.title}
          align="center"
        />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {a.values.items.map((v, i) => (
            <li
              key={v.title}
              className={`card-lift rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-card ${i === a.values.items.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
            >
              <IconBadge icon={valueIcons[i] ?? Handshake} tone={(['navy', 'sky', 'gold'] as const)[i % 3]} />
              <h3 className="mt-5 text-xl font-semibold">{v.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{v.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="mist" labelledBy="about-honesty">
        <div className="mx-auto max-w-3xl rounded-[var(--radius-card)] border-l-4 border-crimson bg-white p-8 shadow-card">
          <h2 id="about-honesty" className="text-2xl font-semibold">
            {a.honesty.title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">{a.honesty.text}</p>
        </div>
      </Section>

      <CtaBand id="about-cta" title={a.cta.title} text={a.cta.text}>
        <ButtonLink to={localePath(locale, 'join')} variant="gold" size="lg" className="uppercase tracking-wide">
          {a.cta.primary}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </ButtonLink>
        <ButtonLink to={localePath(locale, 'domains')} variant="onDark" size="lg">
          {a.cta.secondary}
        </ButtonLink>
      </CtaBand>
    </PageShell>
  );
}
