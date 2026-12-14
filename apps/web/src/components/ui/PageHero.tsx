import type { ReactNode } from 'react';
import { Container } from './Container';
import { PhotoBackdrop } from './PhotoBackdrop';
import { TypeText } from './TypeText';

/**
 * Bandeau d'ouverture des pages : photos de la communauté en fondu, titre qui s'écrit, texte par-dessus.
 * `photos` : sélection propre à la page. `plain` : fond uni (pages juridiques).
 */
export function PageHero({
  eyebrow,
  title,
  lead,
  plain = false,
  photos,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  plain?: boolean;
  photos?: string[];
  children?: ReactNode;
}) {
  return (
    <div className="hero-bg relative overflow-hidden text-white">
      {plain ? null : <PhotoBackdrop photos={photos} />}
      <Container className="relative py-20 sm:py-28">
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="rise-in mb-4 text-xs font-bold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
          ) : null}
          <h1 className="text-4xl font-semibold leading-[1.1] text-white sm:text-5xl">
            <TypeText text={title} />
          </h1>
          <span className="gold-rule mt-6" aria-hidden="true" />
          {lead ? (
            <p className="rise-in rise-in-3 mt-6 text-lg leading-relaxed text-white/90 sm:text-xl">{lead}</p>
          ) : null}
          {children ? <div className="mt-8">{children}</div> : null}
        </div>
      </Container>
    </div>
  );
}
