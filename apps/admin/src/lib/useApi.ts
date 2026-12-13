import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getJson } from './api';

export interface ApiState<T> {
  data: T | null;
  error: ApiError | null;
  loading: boolean;
  reload: () => void;
}

/** Chargement GET minimal (sans cache persistant : aucune donnée personnelle conservée). */
export function useApi<T>(path: string | null): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (path === null) {
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    // Nouvelle ressource : on vide l'ancienne ; simple rechargement : on garde l'affichage.
    if (lastPath.current !== path) setData(null);
    lastPath.current = path;
    setLoading(true);
    setError(null);
    getJson<T>(path, ctrl.signal)
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(e instanceof ApiError ? e : new ApiError(0, 'network_error', 'Network error'));
        setLoading(false);
      });
    return () => ctrl.abort();
  }, [path, tick]);

  return { data, error, loading, reload };
}
