/**
 * Worker de l'administration : sert l'application (apps/admin/dist), protégée par Cloudflare Access et relaie /api/* vers le Worker de l'API.
 *
 * Toute requête passe d'abord par Cloudflare Access (adresse protégée). Relais par LIAISON DE SERVICE (binding `API` → Worker `yodina-api`) : Cloudflare refuse qu'un Worker appelle un autre
 * Worker du même compte par son adresse workers.dev (erreur 1042). La liaison passe en interne, sans Internet.
 * La requête est transmise telle quelle (méthode, corps, en-têtes dont Origin et CF-Connecting-IP).
 * Repli : API_ORIGIN (adresse publique de l'API), utile seulement hors Cloudflare.
 */
interface Fetcher {
  fetch(request: Request): Promise<Response>;
}
interface Env {
  ASSETS?: Fetcher;
  API?: Fetcher;
  API_ORIGIN?: string;
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      if (env.API) return env.API.fetch(request);
      if (!env.API_ORIGIN) return json(503, { error: { code: 'not_configured' } });
      const target = new URL(url.pathname + url.search, env.API_ORIGIN);
      return fetch(new Request(target.toString(), request));
    }
    if (!env.ASSETS)
      return new Response('Administration en cours de mise en ligne.', { status: 503 });
    return env.ASSETS.fetch(request);
  },
};
