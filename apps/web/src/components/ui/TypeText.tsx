import type { CSSProperties } from 'react';

/** Durée totale maximale de l'écriture d'un titre (ms), et vitesse maximale par lettre. */
const MAX_TOTAL_MS = 1600;
const MAX_STEP_MS = 45;

/**
 * Texte qui s'écrit lettre par lettre quand il entre dans l'écran (voir useScrollReveal et index.css).
 * - Les lettres sont déjà à leur place (invisibles) : la mise en page ne bouge pas pendant l'écriture.
 * - Lecteurs d'écran et moteurs de recherche reçoivent le texte complet (copie sr-only).
 * - Sans JavaScript, le texte est affiché normalement.
 */
export function TypeText({ text }: { text: string }) {
  const chars = Array.from(text);
  const step = Math.min(MAX_STEP_MS, MAX_TOTAL_MS / Math.max(chars.length, 1));
  // Les espaces restent du texte simple : les retours à la ligne se font entre les mots, jamais dans un mot.
  return (
    <span data-type>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((c, i) =>
          c === ' ' ? (
            ' '
          ) : (
            <span key={i} className="type-char" style={{ '--d': `${Math.round(i * step)}ms` } as CSSProperties}>
              {c}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
