import { COMMUNITY_PHOTOS } from '../../config/photos';

/**
 * Fond photographique flouté qui change en fondu (purement décoratif, alt vide).
 * Le texte se place par-dessus. Avec prefers-reduced-motion, une seule photo reste affichée (voir index.css).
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
            loading="eager"
            decoding="async"
            // Photo i visible de 4i à 4i+4 s ; décalage de 2 s : la 1re photo est déjà affichée au chargement.
            style={{ animationDelay: `${i * 4 - 26}s` }}
          />
        ))}
      </div>
      <div className="photo-veil" />
    </div>
  );
}
