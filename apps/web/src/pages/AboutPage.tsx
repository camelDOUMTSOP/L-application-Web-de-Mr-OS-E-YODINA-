import { ArrowRight } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { ButtonLink } from '../components/ui/Button';
import { PhotoTile } from '../components/ui/PhotoTile';
import { PageHero } from '../components/ui/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import { pick, VALUE_PHOTOS, PAGE_PHOTOS } from '../config/photos';
import { localePath, useDict, useLocale } from '../i18n';

export function AboutPage() {
  const d = useDict();
  const locale = useLocale();
  const a = d.about;
  return (
    <PageShell>
      <PageHero photos={PAGE_PHOTOS.about} eyebrow={a.hero.eyebrow} title={a.hero.title} lead={a.hero.lead} />

      <Section labelledBy="about-intro">
        <div data-reveal-group className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading id="about-intro" title={a.intro.title} />
          <div className="space-y-5 text-lg leading-relaxed text-ink-soft">
            {a.intro.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </Section>

      <Section labelledBy="about-founder">
        <div data-reveal-group className="grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <figure className="mx-auto w-full max-w-sm lg:sticky lg:top-28">
            <img
              src="/team/founder.webp"
              alt={a.founder.photoAlt}
              width={900}
              height={1350}
              loading="lazy"
              className="h-auto w-full rounded-[var(--radius-card)] shadow-card"
            />
            <figcaption className="mt-3 text-center text-sm font-semibold text-ink-soft">{a.founder.caption}</figcaption>
          </figure>
          <div>
            <SectionHeading id="about-founder" eyebrow={a.founder.eyebrow} title={a.founder.title} />
            <p className="mt-4 text-xl font-semibold leading-snug text-navy">{a.founder.lead}</p>
            <div className="mt-6 space-y-5 text-lg leading-relaxed text-ink-soft">
              {a.founder.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <h3 className="mt-10 text-2xl font-semibold">{a.founder.callTitle}</h3>
            <div className="mt-4 space-y-5 text-lg leading-relaxed text-ink-soft">
              {a.founder.callParagraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div className="mt-10 rounded-[var(--radius-card)] border-l-4 border-gold bg-mist p-6 sm:p-8">
              <h3 className="text-2xl font-semibold">{a.founder.messageTitle}</h3>
              <div className="mt-4 space-y-4 text-lg leading-relaxed text-ink-soft">
                {a.founder.messageParagraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <p className="mt-6 text-lg font-semibold text-navy">{a.founder.closing}</p>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="mist" labelledBy="about-mission">
        <div data-reveal-group className="grid gap-6 lg:grid-cols-2">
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
        <ul data-reveal-group className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {a.values.items.map((v, i) => (
            <li
              key={v.title}
              className={`group card-lift overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card ${i === a.values.items.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
            >
              <PhotoTile src={pick(VALUE_PHOTOS, i)} className="aspect-[16/10]" position="50% 22%">
                <p className="absolute inset-x-0 bottom-0 p-5 font-display text-2xl font-semibold leading-tight text-white">
                  {v.title}
                </p>
              </PhotoTile>
              <div className="p-6">
                <p className="leading-relaxed text-ink-soft">{v.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="mist" labelledBy="about-honesty">
        <div data-reveal className="mx-auto max-w-3xl rounded-[var(--radius-card)] border-l-4 border-crimson bg-white p-8 shadow-card">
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
