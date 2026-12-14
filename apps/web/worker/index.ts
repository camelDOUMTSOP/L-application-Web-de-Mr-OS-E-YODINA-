/**
 * Worker du site public : sert les fichiers statiques pré-rendus (apps/web/dist) et relaie /api/* vers le Worker de l'API.
 *
 * Remplace le déploiement Cloudflare Pages pour le test sans domaine (l'envoi direct vers Pages est refusé depuis
 * certains environnements). Même origine pour le navigateur : le site et l'API partagent le même nom d'hôte.
 * Variable requise : API_ORIGIN (ex. https://yodina-api.<compte>.workers.dev).
 */
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  API_ORIGIN?: string;
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      if (!env.API_ORIGIN) return json(503, { error: { code: 'not_configured' } });
      const target = new URL(url.pathname + url.search, env.API_ORIGIN);
      // La méthode, le corps et les en-têtes (dont Origin) sont conservés tels quels.
      return fetch(new Request(target.toString(), request));
    }
    return env.ASSETS.fetch(request);
  },
};
