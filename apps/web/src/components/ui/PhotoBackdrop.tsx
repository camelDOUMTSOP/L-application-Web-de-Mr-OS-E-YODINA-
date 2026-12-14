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
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            style={{ animationDelay: `${-i * 4}s` }}
          />
        ))}
      </div>
      <div className="photo-veil" />
    </div>
  );
}
