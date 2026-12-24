import type { ApiErrorBody } from '@yodina/shared';

const BASE = '/api/admin';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type AuthHandler = (status: number) => void;
let authHandler: AuthHandler | null = null;
/** Enregistre le callback appelé sur 401/403 d'une requête de lecture (écran « accès refusé »). */
export function setAuthFailureHandler(handler: AuthHandler | null) {
  authHandler = handler;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (method !== 'GET' && method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    headers['X-Requested-With'] = 'yodina-admin'; // anti-CSRF
  }
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Network error');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    const err = body?.error;
    if ((res.status === 401 || res.status === 403) && method === 'GET') authHandler?.(res.status);
    throw new ApiError(res.status, err?.code ?? 'unknown_error', err?.message ?? res.statusText, err?.fields);
  }
  return res;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await request(path, init);
  return (await res.json().catch(() => null)) as T;
}

export const getJson = <T>(path: string, signal?: AbortSignal) => apiFetch<T>(path, { signal });
export const postJson = <T>(path: string, data: unknown) =>
  apiFetch<T>(path, { method: 'POST', body: JSON.stringify(data) });
export const patchJson = <T>(path: string, data: unknown) =>
  apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(data) });

/** Construit une query string sans valeurs vides. */
export function toQuery(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/** Télécharge un fichier (CSV) via fetch + blob, sans le conserver. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const res = await request(path, { headers: { Accept: 'text/csv' } });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const putJson = <T>(path: string, data: unknown) =>
  apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(data) });
