/** Email normalisé pour la détection des doublons : NFKC, minuscules, sans espaces. */
export function normalizeEmail(email: string): string {
  return email.normalize('NFKC').trim().toLowerCase();
}

/** Échappe % _ \ pour un LIKE ... ESCAPE '\'. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

export const jsonOrNull = (v: unknown): string | null => (v === undefined || v === null ? null : JSON.stringify(v));
export const emptyToNull = (v: string | undefined | null): string | null => (v && v.length > 0 ? v : null);
