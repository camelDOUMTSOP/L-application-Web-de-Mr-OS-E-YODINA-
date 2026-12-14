import { MapPin } from 'lucide-react';
import { COMMUNITY_MEMBERS } from '../../config/members';
import { useDict } from '../../i18n';
import { Section, SectionHeading } from '../ui/Section';

/**
 * Membres de la communauté : défilement horizontal continu (pause au survol / au focus).
 * Sans mouvement (prefers-reduced-motion) : défilement manuel au doigt ou à la souris.
 * Photo, nom et ville uniquement (aucune citation inventée).
 */
export function CommunityMembers() {
  const d = useDict().home.members;
  const loop = [...COMMUNITY_MEMBERS, ...COMMUNITY_MEMBERS];
  return (
    <Section id="members" labelledBy="members-title" tone="mist">
      <SectionHeading id="members-title" eyebrow={d.eyebrow} title={d.title} lead={d.lead} align="center" />
      <div className="marquee mt-12" tabIndex={0} aria-label={d.listLabel}>
        <ul className="marquee-track">
          {loop.map((m, i) => {
            const hidden = i >= COMMUNITY_MEMBERS.length;
            return (
              <li
                key={`${m.slug}-${i}`}
                aria-hidden={hidden || undefined}
                className="group w-56 shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card sm:w-64"
              >
                <div className="photo-tile relative aspect-[4/5] overflow-hidden">
                  <img
                    src={`/team/members/${m.slug}.webp`}
                    alt={hidden ? '' : `${m.name}, ${m.city}`}
                    width={480}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: m.focus ?? '50% 20%' }}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="photo-tile-veil absolute inset-0" aria-hidden="true" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="font-display text-xl font-semibold leading-tight">{m.name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-white/90">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {m.city}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
