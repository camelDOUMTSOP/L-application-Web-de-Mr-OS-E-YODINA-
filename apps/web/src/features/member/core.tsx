import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Loader2 } from 'lucide-react';
import type { FieldErrorCode, Locale, MemberMe } from '@yodina/shared';
import { format, useDict, useLocale } from '../../i18n';
import { member as fr } from '../../i18n/locales/fr/member';
import { member as en } from '../../i18n/locales/en/member';
import { ApiError, apiFetch } from '../../lib/api';
import { Button } from '../../components/ui/Button';

const texts = { fr, en };
export const useText = () => texts[useLocale()];

interface MemberValue {
  me: MemberMe;
  setMe: (me: MemberMe) => void;
  /** Session terminée : retour à la page de connexion. */
  onSignedOut: () => void;
}
export const MemberContext = createContext<MemberValue | null>(null);
export function useMember(): MemberValue {
  const v = useContext(MemberContext);
  if (!v) throw new Error('MemberContext manquant');
  return v;
}

export const memberGet = <T,>(path: string) => apiFetch<T>(`/api/member${path}`);
export const memberSend = <T,>(path: string, data: unknown = {}, method = 'POST') => apiFetch<T>(`/api/member${path}`, { method, body: JSON.stringify(data) });

/** Charge une page de l'espace. Une session expirée renvoie à la connexion. */
export function useLoad<T>(path: string) {
  const { onSignedOut } = useMember();
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData(await memberGet<T>(path));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onSignedOut();
      else setFailed(true);
    }
  }, [path, onSignedOut]);
  useEffect(() => void load(), [load]);
  return { data, setData, failed, load };
}

export type Feedback = { ok: boolean; text: string } | null;

/** Exécute une action avec un seul envoi à la fois et un message clair en cas d'échec. */
export function useAction() {
  const t = useText();
  const { onSignedOut } = useMember();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [fields, setFields] = useState<Partial<Record<string, FieldErrorCode>>>({});
  const run = async (action: () => Promise<void>, success?: string, onError?: (e: ApiError) => string | null) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    setFields({});
    try {
      await action();
      if (success) setFeedback({ ok: true, text: success });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onSignedOut();
      if (e instanceof ApiError && e.fields) setFields(e.fields as Partial<Record<string, FieldErrorCode>>);
      const custom = e instanceof ApiError ? onError?.(e) : null;
      setFeedback({ ok: false, text: custom ?? (e instanceof ApiError && e.status === 429 ? t.tooMany : e instanceof ApiError && e.fields ? t.profile.fix : t.actionError) });
    } finally {
      setBusy(false);
    }
  };
  return { busy, feedback, setFeedback, fields, run };
}

/** Message d'erreur d'un champ, dans la langue du site. */
export function useFieldText(fields: Partial<Record<string, FieldErrorCode>>, limits: Record<string, [number, number]>) {
  const e = useDict().form.errors;
  return (name: string): string | undefined => {
    const code = fields[name];
    if (!code) return undefined;
    const [min, max] = limits[name] ?? [1, 1];
    return code === 'too_short' ? format(e.too_short, { min }) : code === 'too_long' ? format(e.too_long, { max }) : e[code];
  };
}

export function FeedbackText({ feedback }: { feedback: Feedback }) {
  return (
    <div aria-live="polite" data-testid="member-feedback">
      {feedback ? (
        <p className={`mt-3 flex items-start gap-2 rounded-xl p-3 text-sm font-semibold ${feedback.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-crimson-100 text-crimson'}`}>
          {feedback.ok ? <CircleCheck className="size-5 shrink-0" aria-hidden="true" /> : <CircleAlert className="size-5 shrink-0" aria-hidden="true" />}
          {feedback.text}
        </p>
      ) : null}
    </div>
  );
}

export function Spinner() {
  const t = useText();
  return (
    <p role="status" className="flex items-center gap-2 py-10 text-ink-soft">
      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
      {t.loading}
    </p>
  );
}

/** Affiche le chargement ou l'erreur, puis le contenu. */
export function Loaded<T>({ state, children }: { state: { data: T | null; failed: boolean; load: () => Promise<void> }; children: (data: T) => ReactNode }) {
  const t = useText();
  if (state.data) return <>{children(state.data)}</>;
  if (!state.failed) return <Spinner />;
  return (
    <div role="alert" className="rounded-2xl bg-white p-6 shadow-card">
      <p className="font-medium text-crimson">{t.error}</p>
      <Button type="button" variant="outline" className="mt-4" onClick={() => void state.load()}>
        {t.retry}
      </Button>
    </div>
  );
}

export const card = 'rounded-[var(--radius-card)] bg-white p-5 shadow-card sm:p-6';
export const Empty = ({ children }: { children: ReactNode }) => <p className={`${card} text-ink-soft`}>{children}</p>;

/** Texte dans la langue choisie ; le français sert de repli si la traduction n'existe pas. */
export const pick = (locale: Locale, frText: string, enText: string | null) => (locale === 'en' && enText ? enText : frText);
export const langOf = (locale: Locale, enText: string | null) => (locale === 'en' && enText ? 'en' : 'fr');
export const day = (iso: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(iso));
export const dayTime = (iso: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
/** Date seule (AAAA-MM-JJ) : jamais décalée par le fuseau horaire. */
export const plainDay = (ymd: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${ymd}T00:00:00Z`));
export const monthName = (ym: string, locale: Locale) => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${ym}-01T00:00:00Z`));
export const waLink = (n: string, message?: string) => `https://wa.me/${n.replace(/\D/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
