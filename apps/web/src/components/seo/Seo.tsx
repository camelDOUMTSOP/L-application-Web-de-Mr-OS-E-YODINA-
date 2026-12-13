import { useContext, useEffect } from 'react';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@yodina/shared';
import { SITE } from '../../config/site';
import { useDict, useLocale } from '../../i18n';
import {
  HeadCollectorContext,
  applyHead,
  type HeadData,
  type HeadTag,
} from '../../lib/head';

/** URL absolue d'une page : `pageUrl('fr', 'about')` → https://…/fr/about (accueil : /fr, sans « / » final). */
export const pageUrl = (locale: Locale, path = '') =>
  `${SITE.siteUrl}/${locale}${path ? `/${path.replace(/^\//, '')}` : ''}`;

export const OG_LOCALE: Record<Locale, string> = { fr: 'fr_FR', en: 'en_US' };

export interface SeoProps {
  title: string;
  description: string;
  /** Chemin de la route relatif à /:lang (vide = accueil). `null` : page sans URL canonique (404). */
  path: string | null;
  noindex?: boolean;
  /** Objets JSON-LD à insérer. */
  jsonLd?: object[];
}

export function buildHead(locale: Locale, siteName: string, p: SeoProps): HeadData {
  const meta = (attrs: Record<string, string>): HeadTag => ({ tag: 'meta', attrs });
  const tags: HeadTag[] = [
    meta({ name: 'description', content: p.description }),
    meta({ name: 'robots', content: p.noindex ? 'noindex, nofollow' : 'index, follow' }),
  ];
  if (p.path !== null) {
    const canonical = pageUrl(locale, p.path);
    tags.push({ tag: 'link', attrs: { rel: 'canonical', href: canonical } });
    for (const l of LOCALES) {
      tags.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: l, href: pageUrl(l, p.path) } });
    }
    tags.push({
      tag: 'link',
      attrs: { rel: 'alternate', hreflang: 'x-default', href: pageUrl(DEFAULT_LOCALE, p.path) },
    });
    tags.push(meta({ property: 'og:url', content: canonical }));
    for (const l of LOCALES) {
      if (l !== locale) tags.push(meta({ property: 'og:locale:alternate', content: OG_LOCALE[l] }));
    }
  }
  const image = `${SITE.siteUrl}/brand/og-image.png`;
  tags.push(
    meta({ property: 'og:type', content: 'website' }),
    meta({ property: 'og:site_name', content: siteName }),
    meta({ property: 'og:title', content: p.title }),
    meta({ property: 'og:description', content: p.description }),
    meta({ property: 'og:locale', content: OG_LOCALE[locale] }),
    meta({ property: 'og:image', content: image }),
    meta({ property: 'og:image:width', content: '1200' }),
    meta({ property: 'og:image:height', content: '630' }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
    meta({ name: 'twitter:title', content: p.title }),
    meta({ name: 'twitter:description', content: p.description }),
    meta({ name: 'twitter:image', content: image }),
  );
  for (const data of p.jsonLd ?? []) {
    tags.push({
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      text: JSON.stringify(data),
    });
  }
  return { lang: locale, title: p.title, tags };
}

/**
 * Métadonnées de la page : balises <title>/<meta>/<link>, hreflang, Open Graph, Twitter, JSON-LD.
 * Rendu serveur : dépose les données dans le collecteur fourni par le pré-rendu.
 * Rendu client : met à jour `document.head` après le rendu (navigation incluse).
 */
export function Seo(props: SeoProps) {
  const collector = useContext(HeadCollectorContext);
  const locale = useLocale();
  const siteName = useDict().seo.siteName;
  const head = buildHead(locale, siteName, props);
  if (collector) collector.current = head;

  const key = JSON.stringify(head);
  useEffect(() => {
    if (!collector) applyHead(JSON.parse(key) as HeadData);
  }, [key, collector]);
  return null;
}
