import { describe, expect, it } from 'vitest';
import { base64url } from '../src/lib/crypto';
import { verifyAccessJwt, type Jwk } from '../src/middleware/access';

const enc = new TextEncoder();
const b64 = (o: unknown) => base64url(enc.encode(JSON.stringify(o)));

async function setup() {
  const kp = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey('jwk', kp.publicKey)) as { n: string; e: string; kty: string };
  const key: Jwk = { kid: 'k1', kty: jwk.kty, n: jwk.n, e: jwk.e };
  const sign = async (claims: Record<string, unknown>, header: Record<string, unknown> = { alg: 'RS256', kid: 'k1' }) => {
    const h = b64(header);
    const p = b64(claims);
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, enc.encode(`${h}.${p}`));
    return `${h}.${p}.${base64url(new Uint8Array(sig))}`;
  };
  return { key, sign };
}

const opts = (key: Jwk) => ({ keys: [key], issuer: 'https://team.cloudflareaccess.com', audience: 'aud123', now: 1_000 });
const good = { email: 'a@b.c', aud: ['aud123'], iss: 'https://team.cloudflareaccess.com', exp: 2_000 };

describe('verifyAccessJwt', () => {
  it('accepte un jeton valide', async () => {
    const { key, sign } = await setup();
    expect((await verifyAccessJwt(await sign(good), opts(key)))?.email).toBe('a@b.c');
  });
  it('refuse : expiré, mauvaise audience, mauvais émetteur, signature altérée, alg none', async () => {
    const { key, sign } = await setup();
    expect(await verifyAccessJwt(await sign({ ...good, exp: 500 }), opts(key))).toBeNull();
    expect(await verifyAccessJwt(await sign({ ...good, aud: ['autre'] }), opts(key))).toBeNull();
    expect(await verifyAccessJwt(await sign({ ...good, iss: 'https://evil.example' }), opts(key))).toBeNull();
    const t = await sign(good);
    const parts = t.split('.');
    expect(await verifyAccessJwt(`${parts[0]}.${b64({ ...good, email: 'root@x.y' })}.${parts[2]}`, opts(key))).toBeNull();
    expect(await verifyAccessJwt(await sign(good, { alg: 'none', kid: 'k1' }), opts(key))).toBeNull();
    expect(await verifyAccessJwt('abc', opts(key))).toBeNull();
  });
  it('refuse une clé inconnue', async () => {
    const a = await setup();
    const b = await setup();
    expect(await verifyAccessJwt(await a.sign(good), opts(b.key))).toBeNull();
  });
});
