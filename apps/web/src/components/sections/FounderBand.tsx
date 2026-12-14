import { ArrowRight } from 'lucide-react';
import { localePath, useDict, useLocale } from '../../i18n';
import { ButtonLink } from '../ui/Button';
import { TypeText } from '../ui/TypeText';
import { Section } from '../ui/Section';

/** Présentation du fondateur sur l'accueil : photo réelle et texte de la page « À propos » (aucun texte ajouté). */
export function FounderBand() {
  const d = useDict();
  const locale = useLocale();
  const f = d.about.founder;
  return (
    <Section tone="white" labelledBy="founder-band-title">
      <div data-reveal-group className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <figure className="mx-auto w-full max-w-sm">
          <div className="photo-tile relative overflow-hidden rounded-[var(--radius-card)] shadow-card">
            <img
              src="/team/founder.webp"
              alt={f.photoAlt}
              width={900}
              height={1350}
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] h-full w-full object-cover"
              style={{ objectPosition: '50% 20%' }}
            />
          </div>
          <figcaption className="mt-3 text-center text-sm font-semibold text-ink-soft">{f.caption}</figcaption>
        </figure>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">{f.eyebrow}</p>
          <h2 id="founder-band-title" className="mt-3 text-3xl font-semibold sm:text-4xl">
            <TypeText text={f.title} />
          </h2>
          <span className="gold-rule mt-5" aria-hidden="true" />
          <p className="mt-6 text-xl font-semibold leading-snug text-navy">{f.lead}</p>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">{f.paragraphs[0]}</p>
          <ButtonLink to={localePath(locale, 'about')} variant="outline" className="mt-8">
            {d.common.learnMore}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}
