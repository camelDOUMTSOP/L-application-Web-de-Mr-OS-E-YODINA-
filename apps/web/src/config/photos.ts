/**
 * Photos de la communauté, par emplacement. Fichiers WebP dans apps/web/public/photos/.
 * Pour remplacer une image (ou par de vraies photos d'événements), changer le fichier ou la liste ci-dessous.
 * Ne jamais ajouter une image avec filigrane de banque d'images, ni une image qui ne montre pas la communauté.
 */
const p = (name: string) => `/photos/${name}.webp`;

/** Fond du héros : 6 photos (la rotation de PhotoBackdrop est calée sur 6). */
export const HERO_PHOTOS: string[] = [
  p('communaute-formation'),
  p('communaute-escaliers'),
  p('equipe-bureau'),
  p('solidarite-mains'),
  p('formation-enseignante'),
  p('mentorat'),
];
/** Fond flouté par défaut (héros et bandeaux des pages). */
export const COMMUNITY_PHOTOS = HERO_PHOTOS;

/** « Pourquoi rejoindre YODINA » : 6 cartes. */
export const WHY_PHOTOS: string[] = [
  p('competences-ordinateur'),
  p('entrepreneuriat-poignee-de-main'),
  p('numerique-ordinateur'),
  p('equipe-bureau'),
  p('communaute-formation'),
  p('reseau-visioconference'),
];

/** Accompagnements (3 cartes). */
export const PROGRAM_PHOTOS: string[] = [p('mentorat'), p('marche-entrepreneur'), p('numerique-ordinateur')];

/**
 * Valeurs (7 cartes, dans l'ordre des titres) : Solidarité, Apprentissage (une formation en salle),
 * Discipline (travail concentré), Innovation, Intégrité, Leadership (un mentor qui guide), Collaboration.
 */
export const VALUE_PHOTOS: string[] = [
  p('solidarite-mains'),
  p('communaute-formation'),
  p('competences-ordinateur'),
  p('communaute-escaliers'),
  p('equipe-bureau'),
  p('mentorat'),
  p('entrepreneuriat-poignee-de-main'),
];

/** Domaines d'objectifs (6 sections). */
export const DOMAIN_PHOTOS: string[] = [
  p('marche-entrepreneur'),
  p('numerique-ordinateur'),
  p('solidarite-mains'),
  p('engagement-poignee-de-main'),
  p('reseau-visioconference'),
  p('communaute-formation'),
];

/** Photo n° i d'une liste, en bouclant. */
export const pick = (list: string[], i: number): string => list[i % list.length] ?? list[0]!;
