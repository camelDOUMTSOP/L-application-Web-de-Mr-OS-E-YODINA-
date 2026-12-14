import { ArrowRight } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { ButtonLink } from '../components/ui/Button';
import { CheckList } from '../components/ui/CheckList';
import { Container } from '../components/ui/Container';
import { PhotoTile } from '../components/ui/PhotoTile';
import { PageHero } from '../components/ui/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import { pick, PROGRAM_PHOTOS, PAGE_PHOTOS } from '../config/photos';
import { localePath, useDict, useLocale } from '../i18n';

export function ProgramsPage() {
  const d = useDict();
  const locale = useLocale();
  const p = d.programs;
  return (
    <PageShell>
      <PageHero photos={PAGE_PHOTOS.programs} eyebrow={p.hero.eyebrow} title={p.hero.title} lead={p.hero.lead} />

      <div className="bg-gold-100">
        <Container className="flex items-start gap-4 py-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-navy">{p.freeBanner.title}</h2>
            <p className="mt-1 max-w-3xl leading-relaxed text-ink">{p.freeBanner.text}</p>
          </div>
        </Container>
      </div>

      <div className="bg-mist py-14 sm:py-20">
        <Container className="space-y-8">
          {p.items.map((it, i) => (
            <article
              key={it.id}
              id={it.id}
              aria-labelledby={`${it.id}-title`}
              className="scroll-mt-4 rounded-[var(--radius-card)] border border-line bg-white p-8 shadow-card sm:p-10"
            >
              <div data-reveal-group className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
                <div>
                  <PhotoTile src={pick(PROGRAM_PHOTOS, i)} className="aspect-[16/9] rounded-2xl" position="50% 25%">
                    <span className="absolute left-4 top-4 rounded-full bg-emerald-700 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                      {d.common.free}
                    </span>
                  </PhotoTile>
                  <h2 id={`${it.id}-title`} className="mt-5 text-3xl font-semibold">
                    {it.title}
                  </h2>
                  <span className="gold-rule mt-4" aria-hidden="true" />
                  <p className="mt-5 text-lg leading-relaxed text-ink-soft">{it.intro}</p>
                  <ButtonLink to={localePath(locale, 'join')} variant="primary" className="mt-7 uppercase tracking-wide">
                    {p.join}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonLink>
                </div>
                <div className="rounded-2xl bg-mist p-6 sm:p-7">
                  <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-sky-700">
                    {p.coversLabel}
                  </h3>
                  <CheckList items={it.covers} className="mt-4" />
                </div>
              </div>
            </article>
          ))}
        </Container>
      </div>

      <Section labelledBy="steps-title">
        <SectionHeading id="steps-title" title={p.steps.title} align="center" />
        <ol data-reveal-group className="mt-12 grid gap-6 md:grid-cols-3">
          {p.steps.items.map((s, i) => (
            <li key={s.title} className="relative rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-card">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full bg-navy font-display text-lg font-semibold text-gold"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <CtaBand id="programs-cta" title={p.cta.title} text={p.cta.text}>
        <ButtonLink to={localePath(locale, 'join')} variant="gold" size="lg" className="uppercase tracking-wide">
          {p.cta.primary}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </ButtonLink>
      </CtaBand>
    </PageShell>
  );
}
