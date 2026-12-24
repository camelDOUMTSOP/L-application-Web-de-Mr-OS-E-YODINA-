import { useLocation } from 'react-router';
import { routes } from '../../app/routes';
import { useDict, useLocale } from '../../i18n';
import { SITE } from '../../config/site';
import { pageUrl, Seo } from './Seo';

/** Clé du dictionnaire `seo.pages` pour chaque route. */
const PAGE_KEYS = {
  '': 'home',
  about: 'about',
  domains: 'domains',
  programs: 'programs',
  representative: 'representative',
  'representative/payment': 'payment',
  join: 'join',
  'join/confirmation': 'confirmation',
  contact: 'contact',
  privacy: 'privacy',
  terms: 'terms',
  'marketing/confirm': 'marketingConfirm',
  member: 'member',
} as const;

type PageKey = (typeof PAGE_KEYS)[keyof typeof PAGE_KEYS];
const isKnownPath = (p: string): p is keyof typeof PAGE_KEYS => p in PAGE_KEYS;

/** Applique les métadonnées de la route courante (une seule fois, au niveau du layout de langue). */
export function RouteSeo() {
  const { pathname } = useLocation();
  const locale = useLocale();
  const d = useDict();
  const [, ...rest] = pathname.split('/').filter(Boolean);
  const path = rest.join('/');
  const seoPath = path.startsWith('member/') ? 'member' : path;
  const route = routes.find((r) => r.path === path);

  if (!route || !isKnownPath(seoPath)) {
    const nf = d.seo.pages.notFound;
    return <Seo title={nf.title} description={nf.description} path={null} noindex />;
  }
  const key: PageKey = PAGE_KEYS[seoPath];
  const page = d.seo.pages[key];
  const jsonLd =
    path === ''
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: SITE.name,
            alternateName: SITE.tagline,
            url: pageUrl(locale),
            description: d.seo.organizationDescription,
            areaServed: 'Worldwide',
            availableLanguage: ['fr', 'en'],
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Beni',
              addressRegion: 'Nord-Kivu',
              addressCountry: 'CD',
            },
            contactPoint: SITE.phones.map((p) => ({
              '@type': 'ContactPoint',
              telephone: p.tel,
              contactType: 'customer support',
              availableLanguage: ['fr', 'en'],
            })),
            sameAs: [SITE.facebook],
          },
        ]
      : undefined;
  return (
    <Seo
      title={page.title}
      description={page.description}
      path={path}
      noindex={route.noindex}
      jsonLd={jsonLd}
    />
  );
}
