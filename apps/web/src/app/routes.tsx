import type { ComponentType } from 'react';
import { HomePage } from '../pages/HomePage';
import { AboutPage } from '../pages/AboutPage';
import { DomainsPage } from '../pages/DomainsPage';
import { ProgramsPage } from '../pages/ProgramsPage';
import { RepresentativePage } from '../pages/RepresentativePage';
import { RepresentativePaymentPage } from '../pages/RepresentativePaymentPage';
import { MemberPage } from '../pages/MemberPage';
import { JoinPage } from '../pages/JoinPage';
import { ConfirmationPage } from '../pages/ConfirmationPage';
import { ContactPage } from '../pages/ContactPage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { TermsPage } from '../pages/TermsPage';
import { MarketingConfirmPage } from '../pages/MarketingConfirmPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export interface RouteDef {
  /** Chemin relatif à /:lang (vide = accueil). */
  path: string;
  element: ComponentType;
  /** Page à pré-rendre et à lister dans le sitemap. */
  prerender: boolean;
  /** Page à exclure des moteurs de recherche (noindex). */
  noindex?: boolean;
}

/** Pages de l'espace membre (contenu privé : jamais indexé, jamais pré-rendu avec des données). */
const MEMBER_PATHS = ['member', ...['login', 'trainings', 'events', 'library', 'community', 'network', 'history', 'messages', 'payments', 'profile', 'representative'].map((p) => `member/${p}`)];

/** Table unique des routes : utilisée par le routeur, le pré-rendu et le sitemap. */
export const routes: RouteDef[] = [
  { path: '', element: HomePage, prerender: true },
  { path: 'about', element: AboutPage, prerender: true },
  { path: 'domains', element: DomainsPage, prerender: true },
  { path: 'programs', element: ProgramsPage, prerender: true },
  { path: 'representative', element: RepresentativePage, prerender: true },
  { path: 'representative/payment', element: RepresentativePaymentPage, prerender: true, noindex: true },
  { path: 'join', element: JoinPage, prerender: true },
  { path: 'join/confirmation', element: ConfirmationPage, prerender: true, noindex: true },
  { path: 'contact', element: ContactPage, prerender: true },
  { path: 'privacy', element: PrivacyPage, prerender: true },
  { path: 'terms', element: TermsPage, prerender: true },
  ...MEMBER_PATHS.map((path) => ({ path, element: MemberPage, prerender: true, noindex: true })),
  { path: 'marketing/confirm', element: MarketingConfirmPage, prerender: true, noindex: true },
];

export const notFoundRoute = { element: NotFoundPage };
