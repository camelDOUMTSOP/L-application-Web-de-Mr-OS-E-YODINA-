import type { ComponentType } from 'react';
import { HomePage } from '../pages/HomePage';

export interface RouteDef {
  /** Chemin relatif à /:lang (vide = accueil). */
  path: string;
  element: ComponentType;
  /** Page à pré-rendre et à lister dans le sitemap. */
  prerender: boolean;
}

/** Table unique des routes : utilisée par le routeur, le pré-rendu et le sitemap. */
export const routes: RouteDef[] = [
  { path: '', element: HomePage, prerender: true },
];
