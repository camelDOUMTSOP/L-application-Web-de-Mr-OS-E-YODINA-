import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Check, Copy, Users, MessageCircle, PartyPopper, Send, MailCheck } from 'lucide-react';
import { PROGRAMS, type Program } from '@yodina/shared';
import { PageShell } from '../components/layout/PageShell';
import { ButtonLink, buttonClass } from '../components/ui/Button';
import { SITE } from '../config/site';
import { localePath, useDict, useLocale } from '../i18n';
import { loadResult, parseResult, type RegistrationResult } from '../features/registration/model';

const isProgram = (v: string): v is Program => (PROGRAMS as readonly string[]).includes(v);

function CopyButton({ value }: { value: string }) {
  const t = useDict().confirmation.created;
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
      window.setTimeout(() => setState('idle'), 2500);
    } catch {
      setState('error');
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        data-testid="copy-member-code"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-navy px-4 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
      >
        {state === 'copied' ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
        {state === 'copied' ? t.copied : t.copy}
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' ? t.copied : ''}
      </span>
      {state === 'error' ? (
        <span role="alert" className="text-sm font-medium text-crimson">
          {t.copyError}
        </span>
      ) : null}
    </>
  );
}

export function ConfirmationPage() {
  const d = useDict();
  const t = d.confirmation;
  const locale = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState<RegistrationResult | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // L'état de navigation, sinon la copie en sessionStorage ; sans rien : retour au formulaire.
  useEffect(() => {
    const found = parseResult(location.state) ?? loadResult();
    if (found) setResult(found);
    else navigate(localePath(locale, 'join'), { replace: true });
  }, [location.state, locale, navigate]);

  useEffect(() => {
    if (result) headingRef.current?.focus({ preventScroll: false });
  }, [result]);

  if (!result) {
    return (
      <PageShell>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-ink-soft" role="status">
          {t.loading}
        </div>
      </PageShell>
    );
  }

  const created = result.outcome === 'created';
  const programs = created ? result.programs.filter(isProgram) : [];

  return (
    <PageShell>
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:py-14">
          {created ? (
            <PartyPopper aria-hidden="true" className="mx-auto size-12 text-gold" />
          ) : (
            <MailCheck aria-hidden="true" className="mx-auto size-12 text-gold" />
          )}
          <h1
            ref={headingRef}
            tabIndex={-1}
            data-testid="confirmation-title"
            className="mt-4 text-balance font-display text-3xl font-semibold text-white outline-none sm:text-4xl"
          >
            {created ? t.created.title : t.duplicate.title}
          </h1>
        </div>
      </section>

      <section className="bg-mist pb-14 pt-8">
        <div className="mx-auto grid max-w-3xl gap-6 px-4">
          {created ? (
            <>
              <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8" data-testid="welcome-text">
                <div className="grid gap-3 text-lg leading-relaxed text-ink">
                  {t.created.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-emerald-700 bg-emerald-100 p-6" data-testid="registration-status">
                <p className="flex items-center gap-2 font-display text-lg font-semibold text-emerald-700">
                  <Check aria-hidden="true" className="size-5" />
                  {t.created.statusTitle}
                </p>
                <p className="mt-1 text-base text-ink">{t.created.statusText}</p>
                <div className="mt-5 rounded-xl bg-white p-4">
                  <p className="text-sm font-semibold text-ink-soft">{t.created.memberCodeLabel}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    <code
                      data-testid="member-code"
                      className="select-all break-all rounded-lg bg-navy-50 px-3 py-1.5 font-mono text-xl font-bold tracking-wide text-navy"
                    >
                      {result.memberCode}
                    </code>
                    <CopyButton value={result.memberCode} />
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">{t.created.memberCodeHint}</p>
                </div>
                {programs.length > 0 ? (
                  <div className="mt-4" data-testid="chosen-programs">
                    <p className="text-sm font-semibold text-ink-soft">{t.created.programsTitle}</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {programs.map((p) => (
                        <li
                          key={p}
                          className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-navy ring-1 ring-emerald-700/30"
                        >
                          {d.form.programs[p].title}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8" data-testid="duplicate-message">
              <p className="text-lg leading-relaxed text-ink">{t.duplicate.text}</p>
              <p className="mt-3 text-base text-ink-soft">{t.duplicate.help}</p>
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8" data-testid="confirmation-payment">
            <h2 className="font-display text-xl font-semibold text-navy">{t.payment.title}</h2>
            <p className="mt-2">{t.payment.member}</p>
            <p className="mt-2 text-ink-soft">{t.payment.representative}</p>
            <ButtonLink to={localePath(locale, 'representative')} variant="outline" className="mt-4">
              {t.payment.link}
            </ButtonLink>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-display text-xl font-semibold text-navy">{t.nextTitle}</h2>
            <p className="mt-1 text-ink-soft">{t.nextIntro}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <a
                href={SITE.whatsappGroup}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-whatsapp-group"
                className={`${buttonClass('success', 'md')} text-center`}
              >
                <MessageCircle aria-hidden="true" className="size-5 shrink-0" />
                {t.actions.whatsappGroup}
                <span className="sr-only"> {t.actions.newTab}</span>
              </a>
              <a
                href={SITE.phones[0]?.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-contact-admin"
                className={`${buttonClass('primary', 'md')} text-center`}
              >
                <Send aria-hidden="true" className="size-5 shrink-0" />
                {t.actions.contactAdmin}
                <span className="sr-only"> {t.actions.newTab}</span>
              </a>
              <a
                href={SITE.facebook}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-facebook"
                className={`${buttonClass('outline', 'md')} text-center`}
              >
                <Users aria-hidden="true" className="size-5 shrink-0" />
                {t.actions.facebook}
                <span className="sr-only"> {t.actions.newTab}</span>
              </a>
            </div>
            <div className="mt-5 text-center">
              <ButtonLink to={localePath(locale)} variant="ghost">
                {t.actions.home}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
