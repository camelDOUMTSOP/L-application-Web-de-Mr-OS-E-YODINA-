/**
 * Cloudflare Pages Function — relais /api/* vers le Worker de l'API.
 *
 * Sert au déploiement de TEST sans nom de domaine : le site (https://<projet>.pages.dev) et l'API
 * restent « même origine » pour le navigateur (CSP `connect-src 'self'`, contrôle d'Origin du Worker).
 * En production avec un domaine, ce fichier n'est plus utilisé : les routes Worker `<domaine>/api/*`
 * passent devant Pages. Variable Pages requise : API_ORIGIN (ex. https://yodina-api.<compte>.workers.dev).
 */
interface RelayEnv {
  API_ORIGIN?: string;
}

export const onRequest = async (context: { request: Request; env: RelayEnv }): Promise<Response> => {
  const { request, env } = context;
  if (!env.API_ORIGIN) {
    return new Response(JSON.stringify({ error: { code: 'not_configured' } }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    });
  }
  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, env.API_ORIGIN);
  // La méthode, le corps et les en-têtes (dont Origin) sont conservés tels quels.
  return fetch(new Request(target.toString(), request));
};
