/**
 * Worker du site public : sert les fichiers statiques pré-rendus (apps/web/dist) et relaie /api/* vers le Worker de l'API.
 *
 * Relais par LIAISON DE SERVICE (binding `API` → Worker `yodina-api`) : Cloudflare refuse qu'un Worker appelle un autre
 * Worker du même compte par son adresse workers.dev (erreur 1042). La liaison passe en interne, sans Internet.
 * La requête est transmise telle quelle (méthode, corps, en-têtes dont Origin et CF-Connecting-IP).
 * Repli : API_ORIGIN (adresse publique de l'API), utile seulement hors Cloudflare.
 */
interface Fetcher {
  fetch(request: Request): Promise<Response>;
}
interface Env {
  ASSETS: Fetcher;
  API?: Fetcher;
  API_ORIGIN?: string;
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/**
 * Lecture partielle (en-tête Range) : Safari sur iPhone refuse de lire une vidéo sans réponse 206.
 * Si les fichiers statiques répondent déjà en 206, leur réponse est renvoyée telle quelle.
 */
async function partial(request: Request, res: Response): Promise<Response> {
  if (res.status !== 200) return res;
  const headers = new Headers(res.headers);
  headers.set('accept-ranges', 'bytes');
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
  if (request.method !== 'GET' || !m || (!m[1] && !m[2])) return new Response(res.body, { status: 200, headers });
  const body = await res.arrayBuffer();
  const size = body.byteLength;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  }
  headers.set('content-range', `bytes ${start}-${end}/${size}`);
  headers.set('content-length', String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      if (env.API) return env.API.fetch(request);
      if (!env.API_ORIGIN) return json(503, { error: { code: 'not_configured' } });
      const target = new URL(url.pathname + url.search, env.API_ORIGIN);
      return fetch(new Request(target.toString(), request));
    }
    if (url.pathname.startsWith('/video/')) return partial(request, await env.ASSETS.fetch(request));
    return env.ASSETS.fetch(request);
  },
};
