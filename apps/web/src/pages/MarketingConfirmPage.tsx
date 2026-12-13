import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CircleAlert, CircleCheck, Loader2 } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button, ButtonLink } from '../components/ui/Button';
import { ApiError, postJson } from '../lib/api';
import { localePath, useDict, useLocale } from '../i18n';

type State = 'loading' | 'success' | 'invalid' | 'network' | 'unknown';

export function MarketingConfirmPage() {
  const d = useDict().marketing;
  const locale = useLocale();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const unsubscribe = params.get('action') === 'unsubscribe';
  const [state, setState] = useState<State>('loading');
  const [attempt, setAttempt] = useState(0);
  const startedFor = useRef('');

  useEffect(() => {
    if (!token) {
      setState('invalid');
      return;
    }
    const key = `${attempt}|${unsubscribe}|${token}`;
    if (startedFor.current === key) return; // une seule requête, même en mode développement
    startedFor.current = key;
    setState('loading');
    postJson(unsubscribe ? '/api/marketing/unsubscribe' : '/api/marketing/confirm', { token })
      .then(() => setState('success'))
      .catch((e: unknown) => {
        if (e instanceof ApiError) {
          if (e.code === 'network_error') setState('network');
          else if (e.status >= 400 && e.status < 500 && e.status !== 429) setState('invalid');
          else setState('unknown');
        } else setState('unknown');
      });
  }, [token, unsubscribe, attempt]);

  const section = unsubscribe ? d.unsubscribe : d.confirm;
  const failed = state === 'invalid' || state === 'network' || state === 'unknown';

  return (
    <PageShell>
      <section className="bg-mist px-4 py-14">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 text-center shadow-card sm:p-10">
          <h1 className="font-display text-2xl font-semibold text-navy sm:text-3xl">
            {section.title}
          </h1>
          <div className="mt-6" aria-live="polite" data-testid="marketing-status" data-state={state}>
            {state === 'loading' ? (
              <p className="flex items-center justify-center gap-2 text-ink-soft">
                <Loader2 aria-hidden="true" className="size-5 animate-spin" />
                {section.loading}
              </p>
            ) : null}
            {state === 'success' ? (
              <p className="flex flex-col items-center gap-3 text-lg text-ink">
                <CircleCheck aria-hidden="true" className="size-10 text-emerald-700" />
                {section.success}
              </p>
            ) : null}
            {failed ? (
              <div className="flex flex-col items-center gap-3 text-crimson" role="alert">
                <CircleAlert aria-hidden="true" className="size-10" />
                <p className="text-base font-medium">
                  {state === 'invalid' ? d.errors.invalid : state === 'network' ? d.errors.network : d.errors.unknown}
                </p>
                {state !== 'invalid' ? (
                  <Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>
                    {d.errors.retry}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="mt-8">
            <ButtonLink to={localePath(locale)} variant="ghost">
              {d.home}
            </ButtonLink>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
