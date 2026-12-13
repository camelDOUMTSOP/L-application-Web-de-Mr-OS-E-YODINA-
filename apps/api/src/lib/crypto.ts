const enc = new TextEncoder();

export function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function base64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64urlDecode(input: string): Uint8Array {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey(secret: string, usage: Array<'sign' | 'verify'>) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usage);
}

/** HMAC-SHA256 en base64url, avec séparation de domaine. */
export async function hmac(secret: string, purpose: string, data: string): Promise<string> {
  const key = await hmacKey(secret, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${purpose}:${data}`));
  return base64url(new Uint8Array(sig));
}

export async function hmacVerify(secret: string, purpose: string, data: string, sig: string): Promise<boolean> {
  try {
    const key = await hmacKey(secret, ['verify']);
    return await crypto.subtle.verify('HMAC', key, base64urlDecode(sig), enc.encode(`${purpose}:${data}`));
  } catch {
    return false;
  }
}
