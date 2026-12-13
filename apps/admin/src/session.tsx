import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AdminMe, AdminStats } from '@yodina/shared';
import { ApiError, getJson, setAuthFailureHandler } from './lib/api';

type Phase = 'loading' | 'ready' | 'denied' | 'unavailable';

interface Session {
  me: AdminMe | null;
  phase: Phase;
  canWrite: boolean;
  isOwner: boolean;
  unread: number;
  refreshUnread: () => void;
  retry: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<AdminMe | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [unread, setUnread] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setAuthFailureHandler(() => {
      setMe(null);
      setPhase('denied');
    });
    return () => setAuthFailureHandler(null);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    setPhase('loading');
    getJson<AdminMe>('/me', ctrl.signal)
      .then((m) => {
        setMe(m);
        setPhase('ready');
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setMe(null);
        setPhase(e instanceof ApiError && (e.status === 401 || e.status === 403) ? 'denied' : 'unavailable');
      });
    return () => ctrl.abort();
  }, [attempt]);

  const refreshUnread = useCallback(() => {
    getJson<AdminStats>('/stats')
      .then((s) => setUnread(s.unreadMessages))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (phase === 'ready') refreshUnread();
  }, [phase, refreshUnread]);

  const value = useMemo<Session>(
    () => ({
      me,
      phase,
      canWrite: me?.role === 'owner' || me?.role === 'manager',
      isOwner: me?.role === 'owner',
      unread,
      refreshUnread,
      retry: () => setAttempt((a) => a + 1),
    }),
    [me, phase, unread, refreshUnread],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const v = useContext(SessionContext);
  if (!v) throw new Error('SessionProvider manquant');
  return v;
}
