import { useEffect } from 'react';

const PENDING =
  '[data-reveal]:not(.is-revealed), [data-reveal-group] > :not(.is-revealed), [data-type]:not(.is-revealed)';

/**
 * Fait apparaître le contenu au fil du défilement (styles dans index.css).
 * La classe `reveal-ready` n'est ajoutée que si le navigateur sait observer les éléments :
 * sans JavaScript, le contenu pré-rendu reste entièrement visible.
 * Les éléments ajoutés plus tard (témoignages chargés par l'API) sont aussi pris en compte.
 */
export function useScrollReveal(key: string) {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const root = document.documentElement;
    root.classList.add('reveal-ready');

    const io = new IntersectionObserver(
      (entries) => {
        let batch = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          if (el.hasAttribute('data-type')) {
            el.classList.add('is-revealed');
            io.unobserve(el);
            continue;
          }
          // Décalage léger entre les éléments qui apparaissent en même temps (cartes d'une même rangée).
          el.style.transitionDelay = `${Math.min(batch, 5) * 0.1}s`;
          el.classList.add('is-revealed');
          io.unobserve(el);
          batch += 1;
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    const observeAll = () => document.querySelectorAll(PENDING).forEach((el) => io.observe(el));
    observeAll();

    const main = document.getElementById('main');
    const mo = new MutationObserver(observeAll);
    if (main) mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [key]);
}
