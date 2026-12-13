import { MapPin } from 'lucide-react';
import { COMMUNITY_MEMBERS } from '../../config/members';
import { useDict } from '../../i18n';
import { Section, SectionHeading } from '../ui/Section';

/** Membres de la communauté : photo, nom et ville uniquement (aucune citation inventée). */
export function CommunityMembers() {
  const d = useDict().home.members;
  return (
    <Section id="members" labelledBy="members-title">
      <SectionHeading id="members-title" eyebrow={d.eyebrow} title={d.title} lead={d.lead} align="center" />
      <ul aria-label={d.listLabel} className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {COMMUNITY_MEMBERS.map((m) => (
          <li key={m.slug} className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card">
            <img
              src={`/team/members/${m.slug}.webp`}
              alt={`${m.name}, ${m.city}`}
              width={480}
              height={600}
              loading="lazy"
              style={{ objectPosition: m.focus ?? '50% 20%' }}
              className="aspect-[4/5] w-full object-cover"
            />
            <div className="p-4">
              <p className="font-semibold text-navy">{m.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {m.city}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
