import { COMMUNITY_PHOTOS } from '../../config/photos';

/**
 * Fond photographique flouté qui change en fondu (purement décoratif, alt vide).
 * Le texte se place par-dessus. Avec prefers-reduced-motion, même fondu lent mais sans zoom (voir index.css).
 * Les photos sont sur 6 positions : la règle de fondu `photo-stack` est calée sur ce nombre.
 */
export function PhotoBackdrop({ photos = COMMUNITY_PHOTOS }: { photos?: string[] }) {
  return (
    <div aria-hidden="true" className="photo-backdrop">
      <div className="photo-stack">
        {photos.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            // Seule la photo affichée au chargement est prioritaire (elle est l'élément LCP) ;
            // les autres se chargent en différé pour ne pas concurrencer le contenu sur mobile.
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'low'}
            decoding="async"
            // Photo i visible de 6i à 6i+6 s ; décalage de 3 s : la 1re photo est déjà affichée au chargement.
            style={{ animationDelay: `${i * 6 - 39}s` }}
          />
        ))}
      </div>
      <div className="photo-veil" />
    </div>
  );
}
