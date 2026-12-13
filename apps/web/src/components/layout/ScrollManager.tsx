import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * Gère le défilement et le focus à la navigation côté client :
 * - ancre (#testimonials) : défile jusqu'à l'élément ;
 * - nouvelle page : retour en haut et focus sur <main> pour les lecteurs d'écran.
 * Ne fait rien au premier rendu (laisse le navigateur gérer l'URL initiale).
 */
export function ScrollManager() {
  const { pathname, hash } = useLocation();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    const first = previous.current === null;
    const samePage = previous.current === pathname;
    previous.current = pathname;

    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    if (first || samePage) return;
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, hash]);

  return null;
}
