/**
 * Photos réelles de la communauté (fondateur et membres, fournies par la direction de YODINA).
 * Utilisées en fond flouté et en visuels. Pour remplacer par des photos d'événements : modifier cette liste
 * (fichiers WebP dans apps/web/public/). Ne jamais ajouter d'image qui ne montre pas la communauté réelle.
 */
export const COMMUNITY_PHOTOS: string[] = [
  '/team/founder.webp',
  '/team/members/erick-alimasi.webp',
  '/team/members/catherine-mwenge.webp',
  '/team/members/cedric-mukadi.webp',
  '/team/members/rachel.webp',
  '/team/members/monique.webp',
];

/** Photo n° i, en bouclant sur la liste. */
export const photoAt = (i: number): string => COMMUNITY_PHOTOS[i % COMMUNITY_PHOTOS.length] ?? COMMUNITY_PHOTOS[0]!;
