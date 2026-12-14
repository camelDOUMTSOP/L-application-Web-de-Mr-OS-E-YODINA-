import type { ReactNode } from 'react';

/** Visuel photo en haut d'une carte (remplace les icônes). Alt vide si la photo est décorative. */
export function PhotoTile({
  src,
  alt = '',
  position = '50% 25%',
  className = '',
  children,
}: {
  src: string;
  alt?: string;
  position?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`photo-tile relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: position }}
        className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
      />
      <div className="photo-tile-veil absolute inset-0" aria-hidden="true" />
      {children}
    </div>
  );
}
