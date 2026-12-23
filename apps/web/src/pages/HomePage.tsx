import { ArrowRight, Check } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { CommunityMembers } from '../components/sections/CommunityMembers';
import { FounderBand } from '../components/sections/FounderBand';
import { Testimonials } from '../components/sections/Testimonials';
import { PhotoBackdrop } from '../components/ui/PhotoBackdrop';
import { PhotoTile } from '../components/ui/PhotoTile';
import { PresentationVideo } from '../components/ui/PresentationVideo';
import { TypeText } from '../components/ui/TypeText';
import { ButtonLink } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { Section, SectionHeading } from '../components/ui/Section';
import { pick, PROGRAM_PHOTOS, WHY_PHOTOS } from '../config/photos';
import { localePath, useDict, useLocale } from '../i18n';

export function HomePage() {
  const d = useDict();
  const locale = useLocale();
  const h = d.home;

  return (
    <PageShell>
      <section className="hero-bg relative overflow-hidden text-white" aria-labelledby="hero-title">
        <PhotoBackdrop />
        <Container className="relative py-12 sm:py-16 lg:py-20">
          {/* Téléphone : titre, vidéo, texte. Grand écran : texte à gauche, vidéo à droite. */}
          <div className="grid gap-x-12 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[auto_1fr]">
            <div>
              <p className="rise-in mb-5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
                {h.hero.eyebrow}
              </p>
              <h1
                id="hero-title"
                className="text-[2.35rem] font-semibold uppercase leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.1rem]"
              >
                <TypeText text={h.hero.title} />
              </h1>
              <span className="gold-rule mt-6" aria-hidden="true" />
            </div>
            <div className="mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-start">
              <PresentationVideo />
            </div>
            <div>
              <p className="rise-in rise-in-3 mt-6 max-w-2xl text-lg leading-relaxed text-white sm:text-xl">
                {h.hero.lead1}
              </p>
              <p className="rise-in rise-in-3 mt-4 max-w-2xl leading-relaxed text-white/85">
                {h.hero.lead2}
              </p>
              <div className="rise-in rise-in-3 mt-9 flex flex-wrap gap-4">
                <ButtonLink
                  to={localePath(locale, 'join')}
                  variant="gold"
                  size="lg"
                  className="uppercase tracking-wide"
                >
                  {h.hero.primary}
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </ButtonLink>
                <a
                  href={`#${h.community.id}`}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-white/80 px-7 py-3.5 text-base font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white hover:text-navy"
                >
                  {h.hero.secondary}
                </a>
              </div>
              <p className="mt-10 font-display text-xl italic text-gold">{h.hero.slogan}</p>
            </div>
          </div>
        </Container>

        <div className="relative border-t border-white/15 bg-navy-900/60">
          <Container>
            <ul
              aria-label={h.assurances.label}
              className="grid gap-x-6 gap-y-1 py-4 text-sm font-medium text-white/90 sm:grid-cols-2 lg:grid-cols-4"
            >
              {h.assurances.items.map((it) => (
                <li key={it} className="flex min-h-9 items-center gap-2.5">
                  <Check
                    className="h-4 w-4 shrink-0 text-gold"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                  {it}
                </li>
              ))}
            </ul>
          </Container>
        </div>
      </section>

      <Section id={h.community.id} tone="white" labelledBy="community-title">
        <div data-reveal-group className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
          <SectionHeading
            id="community-title"
            eyebrow={h.community.eyebrow}
            title={h.community.title}
          />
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
        <ul data-reveal-group className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {h.why.items.map((it, i) => (
            <li
              key={it.title}
              className="group card-lift overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card"
            >
              <PhotoTile src={pick(WHY_PHOTOS, i)} className="aspect-[16/10]" position="50% 22%">
                <p className="absolute inset-x-0 bottom-0 p-5 font-display text-2xl font-semibold leading-tight text-white">
                  {it.title}
                </p>
              </PhotoTile>
              <div className="p-6">
                <p className="leading-relaxed text-ink-soft">{it.text}</p>
              </div>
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
        <ul data-reveal-group className="mt-12 grid gap-6 lg:grid-cols-3">
          {h.programs.items.map((p, i) => (
            <li
              key={p.id}
              className="group card-lift relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card"
            >
              <PhotoTile src={pick(PROGRAM_PHOTOS, i)} className="aspect-[16/9]" position="50% 25%">
                <span className="absolute left-5 top-5 rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy-900">
                  {d.common.free}
                </span>
              </PhotoTile>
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

      <section aria-labelledby="representative-title" className="bg-gold-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-12 sm:px-8">
          <div className="max-w-2xl">
            <h2 id="representative-title" className="text-2xl font-semibold sm:text-3xl">{d.representative.teaser.title}</h2>
            <p className="mt-3 leading-relaxed text-ink">{d.representative.teaser.text}</p>
          </div>
          <ButtonLink to={localePath(locale, 'representative')} variant="primary" size="lg">
            {d.representative.teaser.cta}
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </ButtonLink>
        </div>
      </section>

      <CommunityMembers />
      <FounderBand />
      <Testimonials />

      <CtaBand id="final-title" title={h.final.title} text={h.final.text} note={h.final.note}>
        <ButtonLink
          to={localePath(locale, 'join')}
          variant="gold"
          size="lg"
          className="uppercase tracking-wide"
        >
          {h.final.cta}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </ButtonLink>
      </CtaBand>
    </PageShell>
  );
}
