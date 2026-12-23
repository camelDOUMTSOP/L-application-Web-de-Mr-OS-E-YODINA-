import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CircleAlert, CircleCheck, Loader2, LockKeyhole } from 'lucide-react';
import { REPRESENTATIVE_TERMS as T, type InstallmentStatus, type PaymentPageState } from '@yodina/shared';
import { PageShell } from '../components/layout/PageShell';
import { Button, ButtonLink } from '../components/ui/Button';
import { ApiError, postJson } from '../lib/api';
import { formatAmount } from '../lib/useOffer';
import { format, localePath, useDict, useLocale } from '../i18n';

const TOKEN_KEY = 'yodina.payment.token';
const PAID_KEY = 'yodina.payment.paid';
const POLL_MS = 7000;
const POLL_MAX = 6;

/** Stockage de l'onglet ; en navigation très restreinte il peut être refusé : on s'en passe alors. */
const store = {
  get: (key: string): string | null => {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string): boolean => {
    try {
      sessionStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
};

/** Le jeton arrive après « # », puis est retiré de la barre d'adresse et gardé le temps de l'onglet. */
function takeToken(): string {
  const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('t');
  if (fromHash && store.set(TOKEN_KEY, fromHash)) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  return fromHash ?? store.get(TOKEN_KEY) ?? '';
}

type ErrorKey = 'invalid' | 'notApproved' | 'network' | 'provider' | 'unknown';
const errorKey = (e: unknown): ErrorKey => {
  if (!(e instanceof ApiError)) return 'unknown';
  if (e.code === 'invalid_token') return 'invalid';
  if (e.code === 'not_approved') return 'notApproved';
  if (e.code === 'network_error') return 'network';
  if (e.code === 'provider_unavailable') return 'provider';
  return 'unknown';
};
const paidCount = (s: PaymentPageState) => s.installments.filter((i) => i.status === 'paid').length;

const badge: Record<InstallmentStatus, string> = {
  paid: 'bg-emerald-100 text-emerald-700',
  due: 'bg-gold text-navy-900',
  later: 'bg-mist text-ink-soft',
  review: 'bg-gold-100 text-navy',
  expired: 'bg-crimson text-white',
};

export function RepresentativePaymentPage() {
  const site = useDict();
  const p = site.payment;
  const locale = useLocale();
  const token = useRef('');
  const [state, setState] = useState<PaymentPageState | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [busy, setBusy] = useState<'load' | 'pay' | null>('load');
  const [polling, setPolling] = useState<'checking' | 'late' | 'confirmed' | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [needAccept, setNeedAccept] = useState(false);

  const load = useCallback(async () => {
    setBusy('load');
    try {
      const s = await postJson<PaymentPageState>('/api/representative/payment', { token: token.current });
      setState(s);
      setError(null);
      return s;
    } catch (e) {
      setError(errorKey(e));
      return null;
    } finally {
      setBusy(null);
    }
  }, []);

  // Retour de SasPay (?done=1) : on attend la confirmation, sans jamais croire la seule adresse de retour.
  useEffect(() => {
    token.current = takeToken();
    if (!token.current) {
      setError('invalid');
      setBusy(null);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const returned = new URLSearchParams(window.location.search).has('done');
    const run = async (attempt: number) => {
      const s = await load();
      if (!active || !returned || !s) return;
      // La page SasPay ne redirige qu'après un succès : tant qu'une tranche reste « à payer », on revérifie.
      const before = Number(store.get(PAID_KEY) ?? '0');
      if (paidCount(s) > before) setPolling('confirmed');
      else if (s.installments.some((i) => i.status === 'review')) setPolling(null);
      else if (attempt >= POLL_MAX) setPolling('late');
      else {
        setPolling('checking');
        timer = setTimeout(() => void run(attempt + 1), POLL_MS);
      }
    };
    void run(1);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [load]);

  const pay = async (e: FormEvent) => {
    e.preventDefault();
    if (!accepted) return setNeedAccept(true);
    setBusy('pay');
    setError(null);
    try {
      const { url } = await postJson<{ url: string }>('/api/representative/checkout', { token: token.current, locale, termsAccepted: true });
      if (state) store.set(PAID_KEY, String(paidCount(state)));
      window.location.assign(url);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) await load();
      else setError(errorKey(err));
      setBusy(null);
    }
  };

  const money = (minor: number) => formatAmount(minor, state?.currency ?? '', locale);
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(iso));
  const due = state?.installments.find((i) => i.status === 'due');
  const has = (s: InstallmentStatus) => state?.installments.some((i) => i.status === s) ?? false;
  const notice = !state
    ? null
    : has('review')
      ? p.review
      : has('expired')
        ? p.expired
        : !due
          ? p.complete
          : !state.open
            ? p.closed
            : null;

  return (
    <PageShell>
      <section className="bg-mist px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-2xl rounded-[var(--radius-card)] bg-white p-6 shadow-card sm:p-10">
          <h1 className="text-3xl font-semibold">{p.title}</h1>
          <span className="gold-rule mt-4" aria-hidden="true" />

          <div aria-live="polite" data-testid="payment-status">
            {busy === 'load' && !state ? (
              <p className="mt-6 flex items-center gap-2 text-ink-soft">
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                {p.loading}
              </p>
            ) : null}
            {polling === 'checking' ? (
              <p className="mt-6 flex items-center gap-3 rounded-xl bg-sky-100 p-4 font-medium text-navy">
                <Loader2 className="size-5 shrink-0 animate-spin" aria-hidden="true" />
                {p.checking}
              </p>
            ) : null}
            {polling === 'late' ? <p className="mt-6 rounded-xl bg-gold-100 p-4 font-medium text-navy">{p.stillChecking}</p> : null}
            {polling === 'confirmed' ? (
              <p className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-100 p-4 font-semibold text-emerald-700">
                <CircleCheck className="size-6 shrink-0" aria-hidden="true" />
                {p.justPaid}
              </p>
            ) : null}
            {notice ? <p className="mt-6 rounded-xl bg-gold-100 p-4 font-medium text-navy" data-testid="payment-notice">{notice}</p> : null}
            {error ? (
              <p role="alert" className="mt-6 flex items-start gap-3 font-medium text-crimson">
                <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                {p.errors[error]}
              </p>
            ) : null}
          </div>

          {state ? (
            <>
              <p className="mt-6 text-ink-soft">{format(p.member, { code: state.memberCode })}</p>
              <ul className="mt-4 divide-y divide-line border-y border-line" data-testid="payment-installments">
                {state.installments.map((i) => (
                  <li key={i.number} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
                    <div>
                      <p className="font-semibold text-navy">{i.number === 1 ? p.first : p.second}</p>
                      <p className="text-sm text-ink-soft">
                        {i.paidAt
                          ? format(p.paidOn, { date: date(i.paidAt), receipt: i.receiptNumber ?? '' })
                          : i.dueAt
                            ? format(p.dueBy, { date: date(i.dueAt), days: T.graceDays })
                            : i.number === 2
                              ? format(p.afterFirst, { months: T.secondInstallmentMonths })
                              : null}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${badge[i.status]}`}>{p.status[i.status]}</span>
                      <span className="min-w-20 text-right font-semibold text-navy">{money(i.amountMinor)}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between py-4 text-ink-soft">
                <span>{p.total}</span>
                <span className="font-semibold text-navy">{money(state.totalMinor)}</span>
              </p>
            </>
          ) : null}

          {state?.open && due && polling !== 'checking' ? (
            <form onSubmit={pay} noValidate className="mt-2 rounded-2xl bg-mist p-5 sm:p-6" data-testid="payment-cart">
              <h2 className="flex flex-wrap items-baseline justify-between gap-2 text-xl font-semibold">
                <span>{p.cart}</span>
                <span className="text-3xl">{money(due.amountMinor)}</span>
              </h2>
              <p className="mt-2 text-sm text-ink-soft">{p.fees}</p>
              <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  className="mt-0.5 size-6 shrink-0 accent-navy"
                  checked={accepted}
                  aria-invalid={needAccept}
                  aria-describedby={needAccept ? 'accept-error' : undefined}
                  onChange={(e) => {
                    setAccepted(e.target.checked);
                    setNeedAccept(false);
                  }}
                  data-testid="payment-accept"
                />
                <span>{p.accept}</span>
              </label>
              {needAccept ? <p id="accept-error" role="alert" className="mt-2 text-sm font-semibold text-crimson">{p.acceptRequired}</p> : null}
              <a
                href={localePath(locale, 'representative')}
                target="_blank"
                rel="noopener"
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-sky-700 underline underline-offset-4"
              >
                {p.terms}
                <span className="sr-only"> {site.layout.contacts.opensNewTab}</span>
              </a>
              <Button type="submit" variant="gold" size="lg" className="mt-3 w-full" disabled={busy !== null} data-testid="payment-submit">
                {busy === 'pay' ? p.redirecting : format(p.pay, { amount: money(due.amountMinor) })}
              </Button>
              <p className="mt-4 flex items-start gap-2 text-sm text-ink-soft">
                <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {p.secure}
              </p>
            </form>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            {(error && error !== 'invalid' && error !== 'notApproved') || polling === 'late' ? (
              <Button type="button" variant="outline" disabled={busy !== null} onClick={() => void load()}>
                {p.refresh}
              </Button>
            ) : null}
            {error || notice || polling === 'late' ? (
              <ButtonLink to={localePath(locale, 'contact')} variant="ghost">
                {p.contact}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
