import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { useDict, useLocale } from '../../i18n';

/**
 * Vidéo de présentation (voix et sous-titres incrustés en français).
 * Rien n'est téléchargé avant le clic (preload="none") : seule l'affiche se charge avec la page.
 * En anglais, des sous-titres traduits s'affichent en haut de l'image ; en français, la piste reste disponible.
 */
export function PresentationVideo() {
  const t = useDict().home.video;
  const locale = useLocale();
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const start = () => {
    setStarted(true);
    const video = ref.current;
    if (!video) return;
    video.focus();
    // Si le navigateur refuse la lecture, les commandes natives restent disponibles.
    void video.play().catch(() => undefined);
  };

  return (
    <div className="relative aspect-video overflow-hidden rounded-[var(--radius-card)] border border-white/20 bg-navy-900 shadow-2xl">
      <video
        key={locale}
        ref={ref}
        data-testid="presentation-video"
        className="h-full w-full object-cover"
        poster="/video/presentation-poster.webp"
        preload="none"
        playsInline
        controls={started}
        tabIndex={started ? 0 : -1}
        aria-label={t.label}
      >
        <source src="/video/presentation.mp4" type="video/mp4" />
        <track kind="captions" src="/video/presentation.fr.vtt" srcLang="fr" label="Français" />
        <track
          kind="subtitles"
          src="/video/presentation.en.vtt"
          srcLang="en"
          label="English"
          default={locale === 'en'}
        />
      </video>
      {!started && (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 flex cursor-pointer items-end bg-gradient-to-t from-navy-900/85 via-navy-900/10 to-transparent p-5 text-left focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-gold sm:p-6"
        >
          <span className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gold text-navy-900 transition-transform group-hover:scale-110 sm:h-16 sm:w-16">
              <Play className="ml-1 h-7 w-7" fill="currentColor" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-lg font-semibold text-white">{t.play}</span>
              <span className="block text-sm text-white/90">{t.duration}</span>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
