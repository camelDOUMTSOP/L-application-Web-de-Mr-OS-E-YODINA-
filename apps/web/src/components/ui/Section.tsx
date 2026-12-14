import type { ReactNode } from 'react';
import { Container } from './Container';
import { TypeText } from './TypeText';

type Tone = 'white' | 'mist' | 'navy';

const tones: Record<Tone, string> = {
  white: 'bg-white',
  mist: 'bg-mist',
  navy: 'bg-navy text-white',
};

interface SectionProps {
  id?: string;
  tone?: Tone;
  /** Id du titre qui nomme la région (aria-labelledby). */
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}

export function Section({ id, tone = 'white', labelledBy, className = '', children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`${tones[tone]} py-16 sm:py-20 lg:py-24 ${className}`}
    >
      <Container>{children}</Container>
    </section>
  );
}

interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: 'left' | 'center';
  onDark?: boolean;
  as?: 'h1' | 'h2';
}

/** Titre de section : petit surtitre, titre serif, filet or, texte d'introduction. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  lead,
  align = 'left',
  onDark = false,
  as: Tag = 'h2',
}: SectionHeadingProps) {
  const center = align === 'center';
  return (
    <div data-reveal className={`max-w-3xl ${center ? 'mx-auto text-center' : ''}`}>
      {eyebrow ? (
        <p
          className={`mb-3 text-xs font-bold uppercase tracking-[0.18em] ${onDark ? 'text-gold' : 'text-sky-700'}`}
        >
          {eyebrow}
        </p>
      ) : null}
      <Tag
        id={id}
        className={`text-3xl font-semibold leading-tight sm:text-4xl ${onDark ? 'text-white' : ''}`}
      >
        <TypeText text={title} />
      </Tag>
      <span className={`gold-rule mt-5 ${center ? 'mx-auto' : ''}`} aria-hidden="true" />
      {lead ? (
        <p className={`mt-5 text-lg leading-relaxed ${onDark ? 'text-white/85' : 'text-ink-soft'}`}>
          {lead}
        </p>
      ) : null}
    </div>
  );
}
