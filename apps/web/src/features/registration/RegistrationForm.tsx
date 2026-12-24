import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRight, CircleAlert, Loader2 } from 'lucide-react';
import { type FieldErrorCode, type RegistrationResponse } from '@yodina/shared';
import { format, localePath, useDict, useLocale } from '../../i18n';
import { ApiError, postJson } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import {
  LIMITS,
  RELATED_ERRORS,
  STEPS,
  STEP_COUNT,
  STEP_FIELDS,
  asErrorCode,
  buildPayload,
  clearDraft,
  defaultValues,
  firstInvalidStep,
  loadDraft,
  saveDraft,
  saveResult,
  stepOfField,
  validateStep,
  type ErrorMap,
  type FormValues,
  type StepNumber,
} from './model';
import { StepPersonal } from './steps/StepPersonal';
import { StepProfession } from './steps/StepProfession';
import { StepInterests } from './steps/StepInterests';
import { StepMotivation } from './steps/StepMotivation';
import { StepPrograms } from './steps/StepPrograms';
import { StepEngagement } from './steps/StepEngagement';
import { StepReview } from './steps/StepReview';

type SubmitError = 'validation' | 'turnstile' | 'verifying' | 'rateLimited' | 'network' | 'unknown';

/** Place le focus sur le premier élément saisissable d'un champ (par son `data-field`). */
function focusField(name: string): boolean {
  const el = document.querySelector<HTMLElement>(`[data-field="${name}"]`);
  if (!el) return false;
  const target = el.matches('input,select,textarea,button,[tabindex]')
    ? el
    : el.querySelector<HTMLElement>('input,select,textarea,button');
  target?.focus();
  return !!target;
}

export function RegistrationForm() {
  const d = useDict().form;
  const locale = useLocale();
  const navigate = useNavigate();
  const { watch, setValue, getValues, reset } = useForm<FormValues>({ defaultValues });
  const values = watch();

  const [step, setStep] = useState<StepNumber>(1);
  const [errors, setErrors] = useState<ErrorMap>({});
  const [token, setToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const submittingRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  /** Quoi focaliser après le prochain changement d'étape : un champ, ou le titre (par défaut). */
  const pendingFocus = useRef<string | 'heading' | null>(null);
  const mounted = useRef(false);
  const skipNext = useRef(false);

  // Brouillon : restauré après le montage (jamais au rendu serveur).
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      reset(draft.values);
      if (draft.step !== 1) skipNext.current = true;
      setStep(draft.step);
    }
    setHydrated(true);
  }, [reset]);

  useEffect(() => {
    if (hydrated) saveDraft(step, values);
  }, [hydrated, step, values]);

  // Focus à chaque changement d'étape : premier champ en erreur, sinon le titre de l'étape.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    cardRef.current?.scrollIntoView({ block: 'start' });
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target && target !== 'heading' && focusField(target)) return;
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const errorText = useCallback(
    (name: string, kind: 'text' | 'choice' = 'text'): string | undefined => {
      const code: FieldErrorCode | undefined = errors[name];
      if (!code) return undefined;
      if (name === 'turnstileToken') return d.errors.turnstileRequired;
      const lim = LIMITS[name] ?? {};
      if (code === 'required') return kind === 'choice' ? d.errors.requiredChoice : d.errors.required;
      if (code === 'too_short') return format(d.errors.too_short, { min: lim.min ?? 1 });
      if (code === 'too_long') return format(d.errors.too_long, { max: lim.max ?? '' });
      return d.errors[code];
    },
    [errors, d],
  );

  const set = useCallback(
    <K extends keyof FormValues>(name: K, value: FormValues[K]) => {
      setValue(name, value as never);
      const related = RELATED_ERRORS[name] ?? [name];
      setErrors((prev) => {
        if (!related.some((k) => prev[k])) return prev;
        const owner = stepOfField(related[0] ?? name);
        const next: ErrorMap = { ...prev };
        const fresh = owner ? validateStep(owner, { ...getValues(), [name]: value }, locale, token) : {};
        for (const k of related) {
          if (!prev[k]) continue;
          const code = fresh[k];
          if (code) next[k] = code;
          else delete next[k];
        }
        return next;
      });
    },
    [setValue, getValues, locale, token],
  );

  const resendRef = useRef<'unused' | 'waiting' | 'done'>('unused');
  const submitRef = useRef<(freshToken: string) => Promise<void>>(async () => undefined);
  const onToken = useCallback((t: string | null) => {
    setToken(t);
    if (t) setErrors((prev) => (prev.turnstileToken ? { ...prev, turnstileToken: undefined } : prev));
    if (t && resendRef.current === 'waiting') {
      resendRef.current = 'done';
      void submitRef.current(t);
    }
  }, []);

  const showErrors = (errs: ErrorMap, target: StepNumber) => {
    setErrors(errs);
    const first = STEP_FIELDS[target].find((k) => errs[k]);
    if (target === step) {
      if (first) focusField(first);
    } else {
      pendingFocus.current = first ?? 'heading';
      setStep(target);
    }
  };

  const goToStep = (target: StepNumber) => {
    setErrors({});
    setSubmitError(null);
    pendingFocus.current = 'heading';
    setStep(target);
  };

  const submit = async (freshToken: string | null = token) => {
    if (submittingRef.current) return;
    const invalid = firstInvalidStep(getValues(), locale, freshToken);
    if (invalid) {
      showErrors(invalid.errors, invalid.step);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await postJson<RegistrationResponse>(
        '/api/registrations',
        buildPayload(getValues(), locale, freshToken ?? ''),
      );
      clearDraft();
      saveResult(res);
      navigate(localePath(locale, 'join/confirmation'), { state: res });
    } catch (e) {
      submittingRef.current = false;
      setSubmitting(false);
      setResetSignal((n) => n + 1); // un jeton Turnstile ne sert qu'une fois
      if (e instanceof ApiError) {
        if (e.fields && Object.keys(e.fields).length > 0) {
          const serverErrors: ErrorMap = {};
          let lowest: StepNumber | null = null;
          for (const [key, code] of Object.entries(e.fields)) {
            const s = stepOfField(key);
            if (!s) continue;
            serverErrors[key] = asErrorCode(code);
            if (lowest === null || s < lowest) lowest = s;
          }
          if (lowest !== null) {
            setSubmitError('validation');
            showErrors(serverErrors, lowest);
            return;
          }
        }
        if (e.code === 'turnstile_failed') {
          // Jeton refusé : un seul renvoi automatique, dès que la nouvelle vérification a réussi.
          resendRef.current = resendRef.current === 'unused' ? 'waiting' : 'done';
          setSubmitError(resendRef.current === 'waiting' ? 'verifying' : 'turnstile');
        }
        else if (e.code === 'rate_limited' || e.status === 429) setSubmitError('rateLimited');
        else if (e.code === 'network_error') setSubmitError('network');
        else setSubmitError('unknown');
      } else {
        setSubmitError('unknown');
      }
    }
  };

  submitRef.current = submit;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (step < STEP_COUNT) {
      const errs = validateStep(step, getValues(), locale, token);
      if (Object.keys(errs).length > 0) {
        showErrors(errs, step);
        return;
      }
      setErrors({});
      pendingFocus.current = 'heading';
      setStep((step + 1) as StepNumber);
    } else {
      void submit();
    }
  };

  const back = () => {
    setErrors({});
    setSubmitError(null);
    if (resendRef.current === 'waiting') resendRef.current = 'done'; // aucun envoi à l'insu du visiteur
    pendingFocus.current = 'heading';
    setStep((step - 1) as StepNumber);
  };

  const stepKey = `s${step}` as const;
  const stepText = d.steps[stepKey];
  const stepErrors = STEP_FIELDS[step].filter((k) => errors[k]);
  const stepProps = { values, set, errors, err: errorText, goToStep };
  const percent = Math.round((step / STEP_COUNT) * 100);
  const progressText = format(d.progress.stepOf, { current: step, total: STEP_COUNT });

  return (
    <div ref={cardRef} className="scroll-mt-20" data-testid="registration-form">
      <div className="mb-4 rounded-2xl bg-white p-4 shadow-card sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-bold uppercase tracking-wide text-navy" data-testid="progress-text">
            {progressText}
          </p>
          <p className="text-sm font-medium text-ink-soft">{stepText.short}</p>
        </div>
        <div
          role="progressbar"
          aria-label={d.progress.label}
          aria-valuemin={1}
          aria-valuemax={STEP_COUNT}
          aria-valuenow={step}
          aria-valuetext={progressText}
          data-testid="progressbar"
          className="mt-2 h-3 overflow-hidden rounded-full bg-navy-100"
        >
          <div
            className="h-full rounded-full bg-emerald-700 transition-[width] duration-300 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <ol className="mt-2 hidden justify-between gap-1 text-xs text-ink-soft md:flex" aria-hidden="true">
          {STEPS.map((s) => (
            <li key={s} className={s === step ? 'font-bold text-navy' : s < step ? 'text-emerald-700' : ''}>
              {s}. {d.steps[`s${s}` as const].short}
            </li>
          ))}
        </ol>
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        aria-label={d.formLabel}
        data-testid="join-form"
        data-step={step}
        className="rounded-2xl bg-white p-5 shadow-card sm:p-8"
      >
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-2xl font-semibold text-navy outline-none"
          data-testid="step-title"
        >
          {stepText.title}
        </h2>
        <p className="mt-1 text-base text-ink-soft">{stepText.intro}</p>
        {step === 1 ? <p className="mt-1 text-sm text-ink-soft">{d.page.allRequired}</p> : null}

        {stepErrors.length > 0 ? (
          <div
            role="alert"
            data-testid="error-summary"
            className="mt-5 rounded-xl border-2 border-crimson bg-crimson-100 p-4 text-crimson"
          >
            <p className="flex items-center gap-2 font-bold">
              <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
              {stepErrors.length === 1
                ? d.errors.summaryOne
                : format(d.errors.summaryMany, { count: stepErrors.length })}
            </p>
            <ul className="mt-2 list-disc pl-6 text-sm font-medium">
              {stepErrors.map((k) => (
                <li key={k}>
                  <a
                    href={`#${k}`}
                    className="inline-flex min-h-8 items-center py-1 underline"
                    onClick={(e) => {
                      e.preventDefault();
                      focusField(k);
                    }}
                  >
                    {d.fieldLabels[k as keyof typeof d.fieldLabels] ?? k}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {submitError ? (
          <div
            role="alert"
            data-testid="submit-error"
            className="mt-5 flex items-start gap-2 rounded-xl border-2 border-crimson bg-crimson-100 p-4 text-sm font-medium text-crimson"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <p>{d.submitErrors[submitError]}</p>
          </div>
        ) : null}

        <div className="mt-6" data-testid={`step-${step}`}>
          {step === 1 ? <StepPersonal {...stepProps} /> : null}
          {step === 2 ? <StepProfession {...stepProps} /> : null}
          {step === 3 ? <StepInterests {...stepProps} /> : null}
          {step === 4 ? <StepMotivation {...stepProps} /> : null}
          {step === 5 ? <StepPrograms {...stepProps} /> : null}
          {step === 6 ? <StepEngagement {...stepProps} /> : null}
          {step === 7 ? <StepReview {...stepProps} onToken={onToken} resetSignal={resetSignal} /> : null}
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <Button type="button" variant="outline" size="lg" onClick={back} data-testid="btn-back" disabled={submitting}>
              <ArrowLeft aria-hidden="true" className="size-5" />
              {d.nav.back}
            </Button>
          ) : (
            <span />
          )}
          {step < STEP_COUNT ? (
            <Button type="submit" variant="primary" size="lg" data-testid="btn-next">
              {d.nav.next}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Button>
          ) : (
            <Button
              type="submit"
              variant="success"
              size="lg"
              disabled={submitting}
              aria-busy={submitting}
              data-testid="btn-submit"
              className="hover:bg-[#0c6a44]!"
            >
              {submitting ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : null}
              {submitting ? d.nav.confirming : d.nav.confirm}
            </Button>
          )}
        </div>
      </form>
      <p className="mt-3 text-center text-xs text-ink-soft">{d.page.draftNote}</p>
    </div>
  );
}
