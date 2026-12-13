import type { ZodError, ZodIssue } from 'zod';

/**
 * Codes d'erreur de champ (traduits côté interface) :
 * required, too_short, too_long, invalid_email, invalid_phone, invalid_country,
 * invalid_choice, must_accept, invalid_value
 */
export type FieldErrorCode =
  | 'required'
  | 'too_short'
  | 'too_long'
  | 'invalid_email'
  | 'invalid_phone'
  | 'invalid_country'
  | 'invalid_choice'
  | 'must_accept'
  | 'invalid_value';

const CUSTOM_CODES = new Set(['required', 'invalid_phone', 'invalid_country', 'empty_update']);

function valueAt(input: unknown, path: ReadonlyArray<PropertyKey>): unknown {
  let cur: unknown = input;
  for (const key of path) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<PropertyKey, unknown>)[key];
  }
  return cur;
}

const isEmpty = (v: unknown) =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' && v.trim() === '') ||
  (Array.isArray(v) && v.length === 0);

/** Convertit un problème de validation Zod en code d'erreur stable. */
export function issueToErrorCode(issue: ZodIssue, input?: unknown): FieldErrorCode {
  if (isEmpty(valueAt(input, issue.path))) return 'required';
  switch (issue.code) {
    case 'custom':
      return CUSTOM_CODES.has(issue.message) ? (issue.message as FieldErrorCode) : 'invalid_value';
    case 'too_small':
      return 'too_short';
    case 'too_big':
      return 'too_long';
    case 'invalid_format':
      return issue.format === 'email' ? 'invalid_email' : 'invalid_value';
    case 'invalid_value':
      return issue.values.length === 1 && issue.values[0] === true ? 'must_accept' : 'invalid_choice';
    case 'invalid_type':
      return 'required';
    default:
      return 'invalid_value';
  }
}

/** Première erreur par champ (clé = premier segment du chemin). */
export function fieldErrors(error: ZodError, input?: unknown): Record<string, FieldErrorCode> {
  const out: Record<string, FieldErrorCode> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_form');
    if (!(key in out)) out[key] = issueToErrorCode(issue, input);
  }
  return out;
}
