import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CircleAlert, CircleCheck, Loader2, Send } from 'lucide-react';
import { contactSchema, fieldErrors, type FieldErrorCode } from '@yodina/shared';
import { format, useDict, useLocale } from '../../i18n';
import { ApiError, postJson } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { TextAreaField, TextField } from '../../components/forms/fields';
import { Turnstile } from '../../components/forms/Turnstile';

interface Values {
  name: string;
  email: string;
  subject: string;
  message: string;
}
const EMPTY: Values = { name: '', email: '', subject: '', message: '' };
const FIELD_ORDER = ['name', 'email', 'subject', 'message', 'turnstileToken'] as const;
const LIMITS: Record<string, { min?: number; max?: number }> = {
  name: { min: 2, max: 120 },
  email: { max: 254 },
  subject: { min: 3, max: 150 },
  message: { min: 10, max: 3000 },
};
type SubmitError = 'validation' | 'turnstile' | 'rateLimited' | 'network' | 'unknown';

function focusField(name: string) {
  const el = document.querySelector<HTMLElement>(`[data-field="${name}"]`);
  el?.focus();
}

export function ContactForm() {
  const dict = useDict();
  const c = dict.contactForm;
  const e = dict.form.errors;
  const locale = useLocale();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<string, FieldErrorCode>>>({});
  const [token, setToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const [sent, setSent] = useState(false);
  const submittingRef = useRef(false);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sent) successRef.current?.focus();
  }, [sent]);

  const validate = (v: Values, t: string | null) => {
    const input = { ...v, locale, turnstileToken: t ?? '' };
    const result = contactSchema.safeParse(input);
    return result.success ? {} : fieldErrors(result.error, input);
  };

  const text = (name: string): string | undefined => {
    const code = errors[name];
    if (!code) return undefined;
    if (name === 'turnstileToken') return e.turnstileRequired;
    const lim = LIMITS[name] ?? {};
    if (code === 'too_short') return format(e.too_short, { min: lim.min ?? 1 });
    if (code === 'too_long') return format(e.too_long, { max: lim.max ?? '' });
    return e[code];
  };

  const set = (name: keyof Values, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      const fresh = validate({ ...values, [name]: value }, token);
      setErrors((prev) => ({ ...prev, [name]: fresh[name] }));
    }
  };

  const onToken = useCallback((t: string | null) => {
    setToken(t);
    if (t) setErrors((prev) => (prev.turnstileToken ? { ...prev, turnstileToken: undefined } : prev));
  }, []);

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (submittingRef.current) return;
    const errs = validate(values, token);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const first = FIELD_ORDER.find((k) => errs[k]);
      if (first) focusField(first);
      return;
    }
    setErrors({});
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await postJson('/api/contact', { ...values, locale, turnstileToken: token });
      setSent(true);
      setValues(EMPTY);
    } catch (err) {
      setResetSignal((n) => n + 1);
      if (err instanceof ApiError) {
        const fieldErrs: Partial<Record<string, FieldErrorCode>> = {};
        for (const [k, code] of Object.entries(err.fields ?? {})) {
          if ((FIELD_ORDER as readonly string[]).includes(k)) fieldErrs[k] = code as FieldErrorCode;
        }
        if (Object.keys(fieldErrs).length > 0) {
          setErrors(fieldErrs);
          setSubmitError('validation');
          const first = FIELD_ORDER.find((k) => fieldErrs[k]);
          if (first) focusField(first);
        } else if (err.code === 'turnstile_failed') setSubmitError('turnstile');
        else if (err.code === 'rate_limited' || err.status === 429) setSubmitError('rateLimited');
        else if (err.code === 'network_error') setSubmitError('network');
        else setSubmitError('unknown');
      } else setSubmitError('unknown');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        data-testid="contact-success"
        className="rounded-2xl border-2 border-emerald-700 bg-emerald-100 p-6 outline-none"
      >
        <p className="flex items-center gap-2 font-display text-xl font-semibold text-emerald-700">
          <CircleCheck aria-hidden="true" className="size-6" />
          {c.success.title}
        </p>
        <p className="mt-2 text-base text-ink">{c.success.text}</p>
        <Button type="button" variant="outline" className="mt-5" onClick={() => setSent(false)}>
          {c.success.again}
        </Button>
      </div>
    );
  }

  const errorKeys = FIELD_ORDER.filter((k) => errors[k]);

  return (
    <form noValidate onSubmit={(ev) => void onSubmit(ev)} aria-label={c.formLabel} data-testid="contact-form" className="grid gap-5">
      <p className="text-sm text-ink-soft">{c.intro}</p>
      {errorKeys.length > 0 ? (
        <div role="alert" className="rounded-xl border-2 border-crimson bg-crimson-100 p-4 text-crimson" data-testid="error-summary">
          <p className="flex items-center gap-2 font-bold">
            <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
            {errorKeys.length === 1 ? e.summaryOne : format(e.summaryMany, { count: errorKeys.length })}
          </p>
          <ul className="mt-2 list-disc pl-6 text-sm font-medium">
            {errorKeys.map((k) => (
              <li key={k}>
                <a
                  href={`#${k}`}
                  className="inline-flex min-h-8 items-center py-1 underline"
                  onClick={(ev) => {
                    ev.preventDefault();
                    focusField(k);
                  }}
                >
                  {c.fieldLabels[k]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {submitError ? (
        <div role="alert" data-testid="submit-error" className="flex items-start gap-2 rounded-xl border-2 border-crimson bg-crimson-100 p-4 text-sm font-medium text-crimson">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p>{c.errors[submitError]}</p>
        </div>
      ) : null}
      <TextField
        id="c-name"
        name="name"
        label={c.fields.name.label}
        placeholder={c.fields.name.placeholder}
        value={values.name}
        onChange={(v) => set('name', v)}
        error={text('name')}
        autoComplete="name"
        maxLength={120}
        testId="contact-name"
      />
      <TextField
        id="c-email"
        name="email"
        type="email"
        inputMode="email"
        label={c.fields.email.label}
        hint={c.fields.email.hint}
        placeholder={c.fields.email.placeholder}
        value={values.email}
        onChange={(v) => set('email', v)}
        error={text('email')}
        autoComplete="email"
        maxLength={254}
        testId="contact-email"
      />
      <TextField
        id="c-subject"
        name="subject"
        label={c.fields.subject.label}
        placeholder={c.fields.subject.placeholder}
        value={values.subject}
        onChange={(v) => set('subject', v)}
        error={text('subject')}
        maxLength={150}
        testId="contact-subject"
      />
      <TextAreaField
        id="c-message"
        name="message"
        label={c.fields.message.label}
        placeholder={c.fields.message.placeholder}
        value={values.message}
        onChange={(v) => set('message', v)}
        error={text('message')}
        rows={6}
        maxLength={3000}
        testId="contact-message"
      />
      <Turnstile
        id="c-turnstile"
        onToken={onToken}
        resetSignal={resetSignal}
        error={errors.turnstileToken ? e.turnstileRequired : undefined}
      />
      <div>
        <Button type="submit" variant="primary" size="lg" disabled={submitting} aria-busy={submitting} data-testid="contact-submit">
          {submitting ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <Send aria-hidden="true" className="size-5" />}
          {submitting ? c.sending : c.submit}
        </Button>
      </div>
    </form>
  );
}
