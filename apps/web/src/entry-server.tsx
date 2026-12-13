import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { LOCALES } from '@yodina/shared';
import { AppRoutes } from './app/App';
import { routes } from './app/routes';
import { SITE } from './config/site';
import { HeadCollectorContext, serializeHead, type HeadCollector } from './lib/head';

export { LOCALES };

/** Rend une URL en HTML + métadonnées de <head>. Utilisé uniquement par scripts/prerender.mjs. */
export function render(url: string): { html: string; head: string; lang: string } {
  const collector: HeadCollector = { current: null };
  const html = renderToString(
    <HeadCollectorContext.Provider value={collector}>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </HeadCollectorContext.Provider>,
  );
  if (!collector.current) throw new Error(`Aucune métadonnée SEO produite pour ${url}`);
  return { html, head: serializeHead(collector.current), lang: collector.current.lang };
}

export const siteUrl = SITE.siteUrl;
export const siteName = SITE.name;
export const prerenderRoutes = routes.map((r) => ({
  path: r.path,
  prerender: r.prerender,
  noindex: !!r.noindex,
}));
