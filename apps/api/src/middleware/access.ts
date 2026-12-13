import type { MiddlewareHandler } from 'hono';
import type { AdminRole } from '@yodina/shared';
import type { AppBindings, Env } from '../env';
import { base64urlDecode } from '../lib/crypto';
import { forbidden, unauthorized } from '../lib/errors';
import { log } from '../lib/logger';
import { findActiveAdminByEmail, touchLastLogin } from '../repositories/admin-users';

export interface Jwk {
  kid: string;
  kty: string;
  alg?: string;
  n: string;
  e: string;
}

export interface AccessClaims {
  email?: string;
  aud?: string | string[];
  iss?: string;
  exp?: number;
  nbf?: number;
}

const dec = new TextDecoder();
const parseJson = <T>(b64: string): T => JSON.parse(dec.decode(base64urlDecode(b64))) as T;

/**
 * Vérifie un JWT Cloudflare Access (RS256) : signature, émetteur, audience, expiration.
 * Fonction pure (clés fournies) pour être testable.
 */
export async function verifyAccessJwt(
  token: string,
  opts: { keys: Jwk[]; issuer: string; audience: string; now?: number },
): Promise<AccessClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts as [string, string, string];
  try {
    const header = parseJson<{ alg?: string; kid?: string }>(h);
    if (header.alg !== 'RS256' || !header.kid) return null;
    const jwk = opts.keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64urlDecode(s),
      new TextEncoder().encode(`${h}.${p}`),
    );
    if (!valid) return null;
    const claims = parseJson<AccessClaims>(p);
    const now = opts.now ?? Math.floor(Date.now() / 1000);
    if (typeof claims.exp !== 'number' || claims.exp <= now) return null;
    if (typeof claims.nbf === 'number' && claims.nbf > now + 30) return null;
    if (claims.iss !== opts.issuer) return null;
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!aud.includes(opts.audience)) return null;
    return claims;
  } catch {
    return null;
  }
}

let jwksCache: { url: string; keys: Jwk[]; at: number } | null = null;
const JWKS_TTL_MS = 60 * 60 * 1000;

async function getKeys(teamDomain: string): Promise<Jwk[]> {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  if (jwksCache && jwksCache.url === url && Date.now() - jwksCache.at < JWKS_TTL_MS) return jwksCache.keys;
  const res = await fetch(url);
  if (!res.ok) throw new Error('jwks_unavailable');
  const data = (await res.json()) as { keys: Jwk[] };
  jwksCache = { url, keys: data.keys, at: Date.now() };
  return data.keys;
}

async function resolveEmail(c: Parameters<MiddlewareHandler<AppBindings>>[0]): Promise<string> {
  const env: Env = c.env;
  // Identité simulée : uniquement hors production, et seulement si explicitement configurée.
  if (env.ENVIRONMENT !== 'production' && env.DEV_ADMIN_EMAIL) return env.DEV_ADMIN_EMAIL.toLowerCase();

  const token = c.req.header('Cf-Access-Jwt-Assertion');
  if (!token || !env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) throw unauthorized();
  let keys: Jwk[];
  try {
    keys = await getKeys(env.CF_ACCESS_TEAM_DOMAIN);
  } catch {
    log.error('access_jwks_unavailable');
    throw unauthorized();
  }
  const claims = await verifyAccessJwt(token, {
    keys,
    issuer: `https://${env.CF_ACCESS_TEAM_DOMAIN}`,
    audience: env.CF_ACCESS_AUD,
  });
  if (!claims?.email) throw unauthorized();
  return claims.email.toLowerCase();
}

/** Authentifie (Cloudflare Access) puis autorise (table admin_users) tout `/api/admin/*`. */
export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  const email = await resolveEmail(c);
  const admin = await findActiveAdminByEmail(c.env.DB, email);
  if (!admin) {
    log.warn('admin_not_authorized');
    throw forbidden('not_an_admin');
  }
  c.set('admin', admin);
  if (c.req.method === 'GET' && c.req.path.endsWith('/me')) await touchLastLogin(c.env.DB, admin.id);
  return next();
};

const RANK: Record<AdminRole, number> = { viewer: 1, manager: 2, owner: 3 };

/** Exige un rôle minimal. */
export const requireRole =
  (min: AdminRole): MiddlewareHandler<AppBindings> =>
  async (c, next) => {
    if (RANK[c.get('admin').role] < RANK[min]) throw forbidden('insufficient_role');
    return next();
  };

/** Anti-CSRF des mutations admin : en-tête personnalisé non envoyable par un formulaire cross-site. */
export const requireAdminCsrfHeader: MiddlewareHandler<AppBindings> = async (c, next) => {
  const m = c.req.method;
  if (m !== 'GET' && m !== 'HEAD' && c.req.header('X-Requested-With') !== 'yodina-admin') {
    throw forbidden('csrf');
  }
  return next();
};
