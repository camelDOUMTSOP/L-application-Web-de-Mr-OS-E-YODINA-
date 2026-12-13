import { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Eye, EyeOff } from 'lucide-react';
import {
  LOCALES,
  TESTIMONIAL_STATUSES,
  testimonialInputSchema,
  type AdminTestimonial,
  type Locale,
  type TestimonialStatus,
} from '@yodina/shared';
import { format, label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { ApiError, patchJson, postJson } from '../lib/api';
import { formatDate } from '../lib/format';
import { useSession } from '../session';
import { Badge, Button, Card, EmptyState, ErrorBox, Field, Loading, LiveRegion, Notice, PageHeader, inputClass, testimonialTone } from '../components/ui';

interface FormState {
  displayName: string;
  country: string;
  content: string;
  locale: Locale;
  publicationConsent: boolean;
  photoConsent: boolean;
  status: TestimonialStatus;
}

const emptyForm: FormState = { displayName: '', country: '', content: '', locale: 'fr', publicationConsent: false, photoConsent: false, status: 'draft' };

function Editor({ initial, editingId, onDone, onCancel }: { initial: FormState; editingId: string | null; onDone: (t: AdminTestimonial) => void; onCancel: () => void }) {
  const d = useDict();
  const [f, setF] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const fe = (k: string) => (errors[k] ? (d.testimonials.fieldErrors as Record<string, string>)[k] ?? d.testimonials.fieldErrors.generic : undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const payload = { ...f, country: f.country.trim() === '' ? null : f.country.trim() };
    const parsed = testimonialInputSchema.safeParse(payload);
    const errs: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) errs[String(issue.path[0] ?? 'generic')] = issue.code;
    if (f.status === 'published' && !f.publicationConsent) errs.status = 'consent';
    setErrors(errs);
    if (!parsed.success || errs.status) return;
    setSaving(true);
    try {
      const saved = editingId
        ? await patchJson<AdminTestimonial>(`/testimonials/${editingId}`, parsed.data)
        : await postJson<AdminTestimonial>('/testimonials', parsed.data);
      onDone(saved);
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
      setServerError(err instanceof ApiError && err.status === 403 ? d.common.errorForbidden : err instanceof ApiError && err.status === 422 ? d.testimonials.invalid : d.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const noConsent = !f.publicationConsent;
  return (
    <Card aria-labelledby="t-form-title" className="mb-6" data-testid="testimonial-form">
      <h2 id="t-form-title" className="mb-4 text-xl font-semibold">
        {editingId ? d.testimonials.editTitle : d.testimonials.newTitle}
      </h2>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="t-name" label={d.testimonials.displayName} error={fe('displayName')}>
            <input ref={first} id="t-name" className={inputClass} value={f.displayName} maxLength={100} onChange={(e) => set('displayName', e.target.value)} aria-invalid={!!errors.displayName} aria-describedby={errors.displayName ? 't-name-err' : undefined} data-testid="t-displayName" />
          </Field>
          <Field id="t-country" label={d.testimonials.country} error={fe('country')}>
            <input id="t-country" className={inputClass} value={f.country} maxLength={100} onChange={(e) => set('country', e.target.value)} data-testid="t-country" />
          </Field>
        </div>
        <Field id="t-content" label={d.testimonials.content} help={d.testimonials.contentHelp} error={fe('content')}>
          <textarea id="t-content" rows={5} maxLength={1500} className={inputClass} value={f.content} onChange={(e) => set('content', e.target.value)} aria-invalid={!!errors.content} aria-describedby={errors.content ? 't-content-help t-content-err' : 't-content-help'} data-testid="t-content" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="t-locale" label={d.testimonials.locale}>
            <select id="t-locale" className={inputClass} value={f.locale} onChange={(e) => set('locale', e.target.value as Locale)}>
              {LOCALES.map((l) => (
                <option key={l} value={l}>
                  {label(d.codes.locale, l)}
                </option>
              ))}
            </select>
          </Field>
          <Field id="t-status" label={d.testimonials.status} error={fe('status')}>
            <select id="t-status" className={inputClass} value={f.status} onChange={(e) => set('status', e.target.value as TestimonialStatus)} data-testid="t-status">
              {TESTIMONIAL_STATUSES.map((s) => (
                <option key={s} value={s} disabled={s === 'published' && noConsent}>
                  {label(d.codes.testimonialStatus, s)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <fieldset className="space-y-2 rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-semibold text-navy">{d.member.consents}</legend>
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 size-5 accent-navy" checked={f.publicationConsent} onChange={(e) => { set('publicationConsent', e.target.checked); if (!e.target.checked && f.status === 'published') set('status', 'draft'); }} data-testid="t-publicationConsent" />
            <span>{d.testimonials.publicationConsent}</span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 size-5 accent-navy" checked={f.photoConsent} onChange={(e) => set('photoConsent', e.target.checked)} data-testid="t-photoConsent" />
            <span>{d.testimonials.photoConsent}</span>
          </label>
          {noConsent && <Notice tone="warn">{d.testimonials.consentRequired}</Notice>}
        </fieldset>
        <div role="alert">{serverError && <Notice tone="error">{serverError}</Notice>}</div>
        {Object.keys(errors).length > 0 && !serverError && <div role="alert"><Notice tone="error">{d.testimonials.invalid}</Notice></div>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving} data-testid="t-save">
            {saving ? d.member.saving : d.common.save}
          </Button>
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            {d.common.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function TestimonialsPage() {
  const d = useDict();
  const locale = useLocale();
  const { canWrite } = useSession();
  const { data, error, loading, reload } = useApi<{ items: AdminTestimonial[] }>('/testimonials');
  const [items, setItems] = useState<AdminTestimonial[]>([]);
  const [editor, setEditor] = useState<{ id: string | null; form: FormState } | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (data) setItems(data.items);
  }, [data]);

  const upsert = (t: AdminTestimonial, created: boolean) => {
    setItems((list) => (created ? [t, ...list] : list.map((x) => (x.id === t.id ? t : x))));
    setEditor(null);
    setFeedback({ tone: 'success', text: created ? d.testimonials.created : d.testimonials.updated });
  };

  const quickStatus = async (t: AdminTestimonial, status: TestimonialStatus) => {
    setBusy(t.id);
    setFeedback(null);
    try {
      const updated = await patchJson<AdminTestimonial>(`/testimonials/${t.id}`, { status });
      upsert(updated, false);
    } catch (e) {
      setFeedback({ tone: 'error', text: e instanceof ApiError && e.status === 403 ? d.common.errorForbidden : d.common.errorGeneric });
    } finally {
      setBusy(null);
    }
  };

  const edit = (t: AdminTestimonial) =>
    setEditor({ id: t.id, form: { displayName: t.displayName, country: t.country ?? '', content: t.content, locale: t.locale, publicationConsent: t.publicationConsent, photoConsent: t.photoConsent, status: t.status } });

  return (
    <>
      <PageHeader
        title={d.testimonials.title}
        intro={d.testimonials.intro}
        actions={canWrite && !editor && (
          <Button onClick={() => { setFeedback(null); setEditor({ id: null, form: emptyForm }); }} data-testid="t-new">
            <Plus className="size-4" aria-hidden="true" />
            {d.testimonials.new}
          </Button>
        )}
      />
      <LiveRegion>{feedback && <div className="mb-4"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}</LiveRegion>
      {!canWrite && <div className="mb-4"><Notice tone="info">{d.common.readOnly}</Notice></div>}
      {editor && canWrite && <Editor initial={editor.form} editingId={editor.id} onCancel={() => setEditor(null)} onDone={(t) => upsert(t, editor.id === null)} />}

      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && items.length === 0 && <EmptyState message={d.testimonials.empty} />}
      {items.length > 0 && (
        <ul className="grid gap-4 lg:grid-cols-2" data-testid="testimonials-list">
          {items.map((t) => (
            <li key={t.id} className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-card" data-testid="testimonial-item">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{t.displayName}</h2>
                  <p className="text-sm text-ink-soft">
                    {[t.country, label(d.codes.locale, t.locale)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Badge tone={testimonialTone(t.status)}>{label(d.codes.testimonialStatus, t.status)}</Badge>
              </div>
              <blockquote className="mt-3 flex-1 whitespace-pre-wrap break-words border-l-4 border-gold pl-3 text-sm text-ink">{t.content}</blockquote>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={t.publicationConsent ? 'good' : 'bad'}>{t.publicationConsent ? d.testimonials.consentGiven : d.testimonials.consentMissing}</Badge>
                {t.photoConsent && <Badge tone="info">{d.testimonials.photoGiven}</Badge>}
              </div>
              <p className="mt-2 text-xs text-ink-soft">{format(d.testimonials.createdOn, { date: formatDate(t.createdAt, locale) })}</p>
              {canWrite && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <Button variant="secondary" onClick={() => edit(t)}>
                    <Pencil className="size-4" aria-hidden="true" />
                    {d.common.edit}
                  </Button>
                  {t.status === 'published' ? (
                    <Button variant="secondary" disabled={busy === t.id} onClick={() => quickStatus(t, 'draft')} data-testid="t-unpublish">
                      <EyeOff className="size-4" aria-hidden="true" />
                      {d.testimonials.unpublish}
                    </Button>
                  ) : (
                    <Button disabled={busy === t.id || !t.publicationConsent} onClick={() => quickStatus(t, 'published')} aria-describedby={!t.publicationConsent ? `why-${t.id}` : undefined} data-testid="t-publish">
                      <Eye className="size-4" aria-hidden="true" />
                      {d.testimonials.publish}
                    </Button>
                  )}
                  {!t.publicationConsent && t.status !== 'published' && (
                    <p id={`why-${t.id}`} className="basis-full text-sm font-medium text-crimson">
                      {d.testimonials.consentRequired}
                    </p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
