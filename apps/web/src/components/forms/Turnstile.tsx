import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { SITE } from '../../config/site';
import { format, useDict, useLocale } from '../../i18n';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js';

interface TurnstileOptions {
  sitekey: string;
  theme?: 'light' | 'dark' | 'auto';
  language?: string;
  size?: 'normal' | 'flexible' | 'compact';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  /** Reçoit le code d'erreur ; `true` = erreur prise en charge par notre page. */
  'error-callback'?: (code?: string) => boolean;
  retry?: 'auto' | 'never';
  'retry-interval'?: number;
  'timeout-callback'?: () => void;
}
interface TurnstileApi {
  render: (el: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

/** Attention : un élément `id="turnstile"` serait exposé comme `window.turnstile` ; on vérifie donc `render`. */
const getApi = (): TurnstileApi | undefined => {
  const api = (window as Window & { turnstile?: unknown }).turnstile as Partial<TurnstileApi> | undefined;
  return api && typeof api.render === 'function' ? (api as TurnstileApi) : undefined;
};

let scriptPromise: Promise<TurnstileApi> | null = null;

/** Charge le script Turnstile une seule fois (rendu explicite, côté client uniquement). */
function loadTurnstile(): Promise<TurnstileApi> {
  const existing = getApi();
  if (existing) return Promise.resolve(existing);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      const api = getApi();
      if (api) resolve(api);
      else reject(new Error('turnstile_unavailable'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('turnstile_load_failed'));
    };
    document.head.appendChild(script);
  }).catch((err: unknown) => {
    scriptPromise = null;
    throw err;
  });
  return scriptPromise;
}

type Status = 'loading' | 'ready' | 'solved' | 'retrying' | 'error' | 'expired';

/** Échecs de suite tolérés avant d'afficher une erreur : Cloudflare réessaie de lui-même entre-temps. */
const MAX_AUTO_RETRIES = 3;

interface TurnstileProps {
  /** Reçoit le jeton, ou null quand il expire / est invalidé. */
  onToken: (token: string | null) => void;
  /** Incrémentez cette valeur pour relancer la vérification (un jeton ne sert qu'une fois). */
  resetSignal?: number;
  /** Id de l'élément (pour le focus sur erreur). */
  id?: string;
  error?: string;
}

/** Widget Cloudflare Turnstile, accessible, thème clair, langue = langue du site. */
export function Turnstile({ onToken, resetSignal = 0, id = 'turnstile-widget', error }: TurnstileProps) {
  const t = useDict().form.turnstile;
  const locale = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let failures = 0;
    setStatus('loading');
    setCode(null);
    loadTurnstile()
      // Réseau mobile instable : un second essai avant d'annoncer un échec.
      .catch(() => new Promise((r) => setTimeout(r, 2000)).then(loadTurnstile))
      .then((api) => {
        if (cancelled || !containerRef.current) return;
        const widgetId = api.render(containerRef.current, {
          sitekey: SITE.turnstileSiteKey,
          theme: 'light',
          language: locale,
          // Le format « flexible » exige au moins 300 px : sur un petit écran, format compact
          // (sinon le widget dépasse et toute la page glisse sur le côté).
          size: containerRef.current.clientWidth < 300 ? 'compact' : 'flexible',
          retry: 'auto',
          'retry-interval': 3000,
          callback: (token) => {
            if (cancelled) return;
            failures = 0;
            setStatus('solved');
            onTokenRef.current(token);
          },
          'expired-callback': () => {
            if (cancelled) return;
            setStatus('expired');
            onTokenRef.current(null);
          },
          'error-callback': (errorCode) => {
            if (cancelled) return true;
            failures += 1;
            setCode(errorCode ?? null);
            setStatus(failures > MAX_AUTO_RETRIES ? 'error' : 'retrying');
            onTokenRef.current(null);
            return true;
          },
          'timeout-callback': () => {
            if (cancelled) return;
            setStatus('expired');
            onTokenRef.current(null);
          },
        });
        widgetRef.current = widgetId;
        setStatus((s) => (s === 'loading' ? 'ready' : s));
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
      const api = getApi();
      if (api && widgetRef.current !== null) {
        try {
          api.remove(widgetRef.current);
        } catch {
          /* widget déjà retiré */
        }
      }
      widgetRef.current = null;
      container.replaceChildren();
      onTokenRef.current(null);
    };
  }, [locale, attempt, resetSignal]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return (
    <div data-testid="turnstile" className="rounded-xl border border-line bg-white p-3 sm:p-4">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy">
        <ShieldCheck aria-hidden="true" className="size-4 text-emerald-700" />
        {t.title}
      </p>
      <div
        id={id}
        data-field="turnstileToken"
        tabIndex={-1}
        ref={containerRef}
        className="min-h-[65px] max-w-full outline-offset-4"
      />
      <div aria-live="polite" className="mt-2 text-sm">
        {status === 'loading' ? <p className="text-ink-soft">{t.loading}</p> : null}
        {status === 'retrying' ? <p className="text-ink-soft">{t.retrying}</p> : null}
        {status === 'solved' ? <p className="font-medium text-emerald-700">{t.done}</p> : null}
        {status === 'expired' ? <p className="text-ink-soft">{t.expired}</p> : null}
        {status === 'error' ? (
          <div role="alert" className="text-crimson">
            <p className="font-medium">{code ? t.failed : t.loadError}</p>
            {code ? <p className="mt-1 text-ink-soft">{format(t.code, { code })}</p> : null}
            <button
              type="button"
              onClick={retry}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-navy px-4 font-semibold text-navy hover:bg-navy hover:text-white"
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              {t.retry}
            </button>
          </div>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-crimson" data-testid="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
