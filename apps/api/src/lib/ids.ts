// Alphabet sans caractères ambigus (0/O, 1/I/L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const newId = () => crypto.randomUUID();

/** Identifiant public lisible et non devinable, ex. YOD-7K3M9QXA. */
export function newMemberCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `YOD-${out}`;
}

export const nowIso = () => new Date().toISOString();
