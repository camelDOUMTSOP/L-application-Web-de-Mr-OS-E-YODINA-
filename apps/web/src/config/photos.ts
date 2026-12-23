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
/** Fond par défaut. */
export const COMMUNITY_PHOTOS = HERO_PHOTOS;

/** Bandeaux d'ouverture : une sélection différente par page (6 photos chacune, rotation calée sur 6). */
export const PAGE_PHOTOS = {
  about: [
    p('communaute-escaliers'),
    p('solidarite-mains'),
    p('equipe-bureau'),
    p('communaute-formation'),
    p('mentorat'),
    p('reseau-visioconference'),
  ],
  domains: [
    p('marche-entrepreneur'),
    p('numerique-ordinateur'),
    p('entrepreneuriat-poignee-de-main'),
    p('competences-ordinateur'),
    p('reseau-visioconference'),
    p('communaute-formation'),
  ],
  programs: [
    p('mentorat'),
    p('communaute-formation'),
    p('numerique-ordinateur'),
    p('formation-enseignante'),
    p('competences-ordinateur'),
    p('marche-entrepreneur'),
  ],
  representative: [
    p('engagement-poignee-de-main'),
    p('communaute-escaliers'),
    p('reseau-visioconference'),
    p('solidarite-mains'),
    p('mentorat'),
    p('equipe-bureau'),
  ],
  contact: [
    p('reseau-visioconference'),
    p('equipe-bureau'),
    p('numerique-ordinateur'),
    p('communaute-escaliers'),
    p('engagement-poignee-de-main'),
    p('solidarite-mains'),
  ],
} satisfies Record<string, string[]>;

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
