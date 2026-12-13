/* global process, console */
// Pré-rendu statique : écrit dist/<lang>/<route>/index.html pour chaque route × langue,
// plus dist/index.html (aiguillage de langue), dist/404.html, sitemap.xml et robots.txt.
// Prérequis : `vite build` (dist/) et `vite build --ssr` (dist-server/) — voir `npm run build`.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrEntry = pathToFileURL(path.join(root, 'dist-server', 'entry-server.js')).href;

const { render, LOCALES, prerenderRoutes, siteUrl } = await import(ssrEntry);
const DEFAULT_LOCALE = 'fr';
const template = await readFile(path.join(dist, 'index.html'), 'utf8');

if (!process.env.VITE_SITE_URL) {
  console.warn(
    `[prerender] VITE_SITE_URL non défini : URLs canoniques/sitemap basées sur ${siteUrl} (à définir en production).`,
  );
}

const esc = (v) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Injecte langue, <head> et contenu dans le gabarit produit par Vite. */
function fill({ lang, head, body }) {
  return template
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

async function write(file, content) {
  const target = path.join(dist, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}

const pages = [];
for (const lang of LOCALES) {
  for (const r of prerenderRoutes.filter((x) => x.prerender)) {
    const url = `/${lang}${r.path ? `/${r.path}` : ''}`;
    const { html, head } = render(url);
    await write(`${url.slice(1)}/index.html`, fill({ lang, head, body: html }));
    pages.push({ path: r.path, noindex: r.noindex });
  }
}
// Les routes sont identiques pour chaque langue : on ne garde qu'une liste par chemin.
const uniquePages = [...new Map(pages.map((p) => [p.path, p])).values()];

// --- 404.html : rendu client uniquement (la langue dépend de l'URL demandée) ---
const notFoundHead = [
  '<title>404 — YODINA</title>',
  '<meta name="robots" content="noindex, nofollow" data-seo>',
].join('\n    ');
const notFoundBody = ''; // #root vide → main.tsx utilise createRoot (pas d'hydratation)
const noscript404 = `<noscript><p style="font-family:sans-serif;padding:1rem"><a href="/fr">YODINA — Français</a> · <a href="/en">YODINA — English</a></p></noscript>`;
await write(
  '404.html',
  fill({ lang: DEFAULT_LOCALE, head: notFoundHead, body: notFoundBody }).replace(
    '</body>',
    `    ${noscript404}\n  </body>`,
  ),
);

// --- index.html racine : aiguillage FR/EN (script externe : la CSP interdit le JS en ligne) ---
const rootUrl = (l) => `${siteUrl}/${l}`;
const alternates = [
  ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l}" href="${rootUrl(l)}">`),
  `<link rel="alternate" hreflang="x-default" href="${rootUrl(DEFAULT_LOCALE)}">`,
].join('\n    ');
const rootPage = `<!doctype html>
<html lang="${DEFAULT_LOCALE}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#12345A" />
    <meta name="robots" content="noindex, follow" />
    <link rel="icon" href="/brand/favicon-32.png" type="image/png" sizes="32x32" />
    <link rel="icon" href="/brand/favicon-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
    <title>YODINA — Your Dream In Action</title>
    <link rel="canonical" href="${rootUrl(DEFAULT_LOCALE)}">
    ${alternates}
    <script src="/lang-redirect.js" defer></script>
    <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#12345a;color:#fff;font-family:system-ui,sans-serif;text-align:center}a{color:#f4c542;font-weight:600}</style>
  </head>
  <body>
    <main>
      <h1 style="font-size:2rem;letter-spacing:.08em">YODINA</h1>
      <p>Your Dream In Action</p>
      <noscript>
        <p><a href="/fr">Français</a> · <a href="/en">English</a></p>
      </noscript>
      <p><a href="/fr">Continuer en français</a> · <a href="/en">Continue in English</a></p>
    </main>
  </body>
</html>
`;
await write('index.html', rootPage);

// --- sitemap.xml (pages indexables uniquement, avec alternates hreflang) ---
const loc = (l, p) => `${siteUrl}/${l}${p ? `/${p}` : ''}`;
const urls = uniquePages
  .filter((p) => !p.noindex)
  .flatMap((p) =>
    LOCALES.map((l) => {
      const links = [
        ...LOCALES.map(
          (a) => `      <xhtml:link rel="alternate" hreflang="${a}" href="${esc(loc(a, p.path))}"/>`,
        ),
        `      <xhtml:link rel="alternate" hreflang="x-default" href="${esc(loc(DEFAULT_LOCALE, p.path))}"/>`,
      ].join('\n');
      return `  <url>\n    <loc>${esc(loc(l, p.path))}</loc>\n${links}\n  </url>`;
    }),
  )
  .join('\n');
await write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
);

// --- robots.txt ---
await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);

// Le bundle SSR n'est plus utile (et ne doit pas être linté ni déployé).
await rm(path.join(root, 'dist-server'), { recursive: true, force: true });

console.log(`[prerender] ${pages.length} pages + 404.html + index.html + sitemap.xml + robots.txt`);
