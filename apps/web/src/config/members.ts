/**
 * Membres présentés sur le site (photo, nom, ville) — fournis par la direction de YODINA.
 * Aucune citation n'est associée : un témoignage n'est publié qu'avec le texte réel de la personne
 * (voir l'admin › Témoignages). Ne pas ajouter une personne sans son accord de publication.
 * En attente (non affichés) : Angelina (nom à vérifier), Rebecca (âge à vérifier).
 */
export interface CommunityMember {
  slug: string;
  name: string;
  city: string;
  /** Position verticale du recadrage de la photo (object-position). */
  focus?: string;
}

export const COMMUNITY_MEMBERS: CommunityMember[] = [
  { slug: 'erick-alimasi', name: 'Erick Alimasi', city: 'Kisangani' },
  { slug: 'catherine-mwenge', name: 'Catherine Mwenge', city: 'Bunia', focus: '50% 15%' },
  { slug: 'cedric-mukadi', name: 'Cédric Mukadi', city: 'Lubumbashi' },
  { slug: 'rachel', name: 'Rachel', city: 'Bunia', focus: '50% 25%' },
  { slug: 'monique', name: 'Monique', city: 'Likasi', focus: '50% 15%' },
];
