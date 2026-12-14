import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { COMMUNITY_MEMBERS } from '../../config/members';
import { useDict } from '../../i18n';
import { Section, SectionHeading } from '../ui/Section';

/** Délai entre deux cartes, en millisecondes. */
const STEP_MS = 3000;
/** Après un geste au doigt, reprise automatique au bout de ce délai. */
const RESUME_AFTER_TOUCH_MS = 5000;

const controlClass =
  'inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-navy text-navy transition-colors hover:bg-navy hover:text-white';

/**
 * Membres de la communauté : carrousel qui avance d'une carte toutes les 3 s.
 * S'arrête au survol, au focus clavier et quand on touche l'écran ; bouton pause (WCAG 2.2.2),
 * boutons précédent / suivant, glissement au doigt (scroll-snap natif).
 * Photo, nom et ville uniquement (aucune citation inventée).
 */
export function CommunityMembers() {
  const d = useDict().home.members;
  const scroller = useRef<HTMLUListElement>(null);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touchedAt, setTouchedAt] = useState(0);
  const [inView, setInView] = useState(false);

  // Ne défile que lorsque le carrousel est à l'écran : le visiteur arrive sur le premier membre.
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.5,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const el = scroller.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const width = card.getBoundingClientRect().width + gap;
    const max = el.scrollWidth - el.clientWidth;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth';
    if (dir > 0 && el.scrollLeft >= max - 4) el.scrollTo({ left: 0, behavior });
    else if (dir < 0 && el.scrollLeft <= 4) el.scrollTo({ left: max, behavior });
    else el.scrollBy({ left: dir * width, behavior });
  }, []);

  useEffect(() => {
    if (!playing || hovered || focused || !inView) return;
    const wait = Math.max(0, touchedAt + RESUME_AFTER_TOUCH_MS - Date.now());
    let interval: number | undefined;
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        if (document.visibilityState === 'visible') step(1);
      }, STEP_MS);
    }, wait);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [playing, hovered, focused, inView, touchedAt, step]);

  return (
    <Section id="members" labelledBy="members-title" tone="mist">
      <SectionHeading id="members-title" eyebrow={d.eyebrow} title={d.title} lead={d.lead} align="center" />
      <div
        className="mt-12"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={(e) => {
          // Pause pendant la navigation clavier seulement (un tap sur un bouton ne doit pas tout figer).
          if (e.target.matches(':focus-visible')) setFocused(true);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
      >
        <ul
          ref={scroller}
          className="member-scroller -mx-4 sm:mx-0"
          tabIndex={0}
          aria-label={d.listLabel}
          onTouchStart={() => setTouchedAt(Date.now())}
          onTouchEnd={() => setTouchedAt(Date.now())}
        >
          {COMMUNITY_MEMBERS.map((m) => (
            <li
              key={m.slug}
              className="group w-[72%] max-w-72 shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card sm:w-64"
            >
              <div className="photo-tile relative aspect-[4/5] overflow-hidden">
                <img
                  src={`/team/members/${m.slug}.webp`}
                  alt={`${m.name}, ${m.city}`}
                  width={480}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: m.focus ?? '50% 20%' }}
                  className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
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
          ))}
        </ul>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button type="button" className={controlClass} onClick={() => step(-1)} aria-label={d.previous}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={controlClass}
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? d.pause : d.play}
          >
            {playing ? (
              <Pause className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
          <button type="button" className={controlClass} onClick={() => step(1)} aria-label={d.next}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Section>
  );
}
