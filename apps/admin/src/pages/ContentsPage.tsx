import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { CONTENT_KINDS, CONTENT_STATUSES, PROGRAMS, contentInputSchema, fieldErrors, type AdminContent, type ContentKind, type ContentParticipant, type ContentStatus, type Program } from '@yodina/shared';
import { format, label, useDict, useLocale } from '../i18n';
import { ApiError, patchJson, postJson, putJson } from '../lib/api';
import { formatDate } from '../lib/format';
import { useApi } from '../lib/useApi';
import { useSession } from '../session';
import { Badge, Button, Card, EmptyState, ErrorBox, Field, LiveRegion, Loading, Notice, PageHeader, inputClass, type Tone } from '../components/ui';

interface LessonForm { id: string; titleFr: string; titleEn: string; textFr: string; textEn: string; url: string }
interface Form {
  kind: ContentKind; program: Program | ''; titleFr: string; titleEn: string; bodyFr: string; bodyEn: string; url: string; location: string;
  startsAt: string; endsAt: string; status: ContentStatus; lessons: LessonForm[];
}

const pad = (n: number) => String(n).padStart(2, '0');
/** ISO (UTC) ↔ champ date-heure du navigateur (heure locale). */
const toLocal = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);
const newLesson = (): LessonForm => ({ id: crypto.randomUUID(), titleFr: '', titleEn: '', textFr: '', textEn: '', url: '' });
const blank = (kind: ContentKind): Form => ({
  kind, program: '', titleFr: '', titleEn: '', bodyFr: '', bodyEn: '', url: '', location: '', startsAt: '', endsAt: '', status: 'draft', lessons: kind === 'training' ? [newLesson()] : [],
});
const fromContent = (c: AdminContent): Form => ({
  kind: c.kind, program: c.program ?? '', titleFr: c.titleFr, titleEn: c.titleEn ?? '', bodyFr: c.bodyFr, bodyEn: c.bodyEn ?? '', url: c.url ?? '', location: c.location ?? '',
  startsAt: toLocal(c.startsAt), endsAt: toLocal(c.endsAt), status: c.status,
  lessons: c.lessons.map((l) => ({ id: l.id, titleFr: l.titleFr, titleEn: l.titleEn ?? '', textFr: l.textFr ?? '', textEn: l.textEn ?? '', url: l.url ?? '' })),
});
const statusTone: Record<ContentStatus, Tone> = { draft: 'warn', published: 'good', archived: 'neutral' };

function Editor({ content, initial, onDone, onCancel }: { content: AdminContent | null; initial: Form; onDone: () => void; onCancel: () => void }) {
  const d = useDict();
  const t = d.contents;
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));
  const setLesson = (i: number, patch: Partial<LessonForm>) => set('lessons', f.lessons.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const err = (k: string) => (errors[k] ? ((t.errors as Record<string, string>)[k] ?? t.errors.other) : undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFailed(null);
    const payload = {
      ...f, program: f.program || null, url: f.url.trim() || null, startsAt: f.kind === 'event' ? toIso(f.startsAt) : null, endsAt: f.kind === 'event' ? toIso(f.endsAt) : null,
      lessons: f.lessons.map((l) => ({ ...l, url: l.url.trim() || null })),
    };
    const parsed = contentInputSchema.safeParse(payload);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error, payload));
    setErrors({});
    setSaving(true);
    try {
      await (content ? putJson(`/contents/${content.id}`, payload) : postJson('/contents', payload));
      onDone();
    } catch (x) {
      if (x instanceof ApiError && x.fields) setErrors(x.fields);
      else setFailed(x instanceof ApiError && x.status === 403 ? d.common.errorForbidden : d.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const input = (k: 'titleFr' | 'titleEn' | 'url' | 'location' | 'startsAt' | 'endsAt', text: string, type = 'text', help?: string) => (
    <Field id={`c-${k}`} label={text} help={help} error={err(k)}>
      <input ref={k === 'titleFr' ? first : undefined} id={`c-${k}`} type={type} className={inputClass} value={f[k]} maxLength={k === 'url' ? 500 : 200} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} data-testid={`c-${k}`} />
    </Field>
  );
  const area = (k: 'bodyFr' | 'bodyEn', text: string) => (
    <Field id={`c-${k}`} label={text} error={err(k)}>
      <textarea id={`c-${k}`} rows={5} maxLength={8000} className={inputClass} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} data-testid={`c-${k}`} />
    </Field>
  );

  return (
    <Card aria-labelledby="c-form-title" className="mb-6" data-testid="content-form">
      <h2 id="c-form-title" className="mb-4 text-xl font-semibold">{content ? format(t.editTitle, { title: content.titleFr }) : t.new[f.kind]}</h2>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {input('titleFr', t.titleFr)}
          {input('titleEn', t.titleEn)}
          {area('bodyFr', t.bodyFr)}
          {area('bodyEn', t.bodyEn)}
          {f.kind === 'event' && input('startsAt', t.startsAt, 'datetime-local')}
          {f.kind === 'event' && input('endsAt', t.endsAt, 'datetime-local')}
          {f.kind === 'event' && input('location', t.location)}
          {f.kind !== 'training' && input('url', t.url, 'url', t.urlHelp[f.kind])}
          <Field id="c-program" label={t.program}>
            <select id="c-program" className={inputClass} value={f.program} onChange={(e) => set('program', PROGRAMS.find((p) => p === e.target.value) ?? '')}>
              <option value="">{t.noProgram}</option>
              {PROGRAMS.map((p) => <option key={p} value={p}>{label(d.codes.program, p)}</option>)}
            </select>
          </Field>
          <Field id="c-status" label={t.status}>
            <select id="c-status" className={inputClass} value={f.status} onChange={(e) => set('status', CONTENT_STATUSES.find((s) => s === e.target.value) ?? 'draft')} data-testid="c-status">
              {CONTENT_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
            </select>
          </Field>
        </div>
        {f.kind === 'training' && (
          <fieldset className="space-y-4">
            <legend className="mb-2 text-lg font-semibold text-navy">{t.lessons}</legend>
            {errors.lessons && <div role="alert"><Notice tone="error">{t.errors.lessons}</Notice></div>}
            {f.lessons.map((l, i) => (
              <div key={l.id} role="group" aria-label={format(t.lesson, { n: i + 1 })} className="space-y-3 rounded-xl border border-line p-4" data-testid="lesson-form">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy">{format(t.lesson, { n: i + 1 })}</p>
                  <div className="flex gap-2">
                    {i > 0 && <Button variant="ghost" onClick={() => { const x = [...f.lessons]; [x[i - 1], x[i]] = [x[i]!, x[i - 1]!]; set('lessons', x); }}><ArrowUp className="size-4" aria-hidden="true" />{t.up}</Button>}
                    <Button variant="ghost" onClick={() => set('lessons', f.lessons.filter((x) => x.id !== l.id))}><Trash2 className="size-4" aria-hidden="true" />{t.removeLesson}</Button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field id={`l-fr-${l.id}`} label={t.titleFr}><input id={`l-fr-${l.id}`} className={inputClass} maxLength={150} value={l.titleFr} onChange={(e) => setLesson(i, { titleFr: e.target.value })} data-testid="lesson-title" /></Field>
                  <Field id={`l-en-${l.id}`} label={t.titleEn}><input id={`l-en-${l.id}`} className={inputClass} maxLength={150} value={l.titleEn} onChange={(e) => setLesson(i, { titleEn: e.target.value })} /></Field>
                  <Field id={`l-tfr-${l.id}`} label={`${t.lessonText} FR`}><textarea id={`l-tfr-${l.id}`} rows={3} maxLength={5000} className={inputClass} value={l.textFr} onChange={(e) => setLesson(i, { textFr: e.target.value })} /></Field>
                  <Field id={`l-ten-${l.id}`} label={`${t.lessonText} EN`}><textarea id={`l-ten-${l.id}`} rows={3} maxLength={5000} className={inputClass} value={l.textEn} onChange={(e) => setLesson(i, { textEn: e.target.value })} /></Field>
                </div>
                <Field id={`l-url-${l.id}`} label={t.lessonUrl}><input id={`l-url-${l.id}`} type="url" className={inputClass} maxLength={500} value={l.url} onChange={(e) => setLesson(i, { url: e.target.value })} /></Field>
              </div>
            ))}
            {f.lessons.length < 40 && <Button variant="secondary" onClick={() => set('lessons', [...f.lessons, newLesson()])} data-testid="lesson-add"><Plus className="size-4" aria-hidden="true" />{t.addLesson}</Button>}
          </fieldset>
        )}
        <div role="alert">{(failed || Object.keys(errors).length > 0) && <Notice tone="error">{failed ?? t.invalid}</Notice>}</div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving} data-testid="c-save">{t.save}</Button>
          <Button variant="secondary" disabled={saving} onClick={onCancel}>{d.common.cancel}</Button>
        </div>
      </form>
    </Card>
  );
}

function Participants({ content }: { content: AdminContent }) {
  const d = useDict();
  const t = d.contents;
  const { data, error, reload } = useApi<{ items: ContentParticipant[] }>(`/contents/${content.id}/participants`);
  const [items, setItems] = useState<ContentParticipant[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (data) setItems(data.items); }, [data]);
  const toggle = async (p: ContentParticipant) => {
    setFailed(false);
    try {
      setItems((await patchJson<{ items: ContentParticipant[] }>(`/contents/${content.id}/participants/${p.memberId}`, { status: p.status === 'attended' ? 'registered' : 'attended' })).items);
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3 className="font-semibold text-navy">{t.participantsTitle}</h3>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {failed && <div role="alert"><Notice tone="error">{d.common.errorGeneric}</Notice></div>}
      {data && items.length === 0 && <p className="mt-2 text-sm text-ink-soft">{t.noParticipants}</p>}
      <ul className="mt-2 divide-y divide-line" data-testid="participants">
        {items.map((p) => (
          <li key={p.memberId} className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-1 text-sm">
            <span>{p.fullName}</span>
            {content.kind === 'event' ? (
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-navy" checked={p.status === 'attended'} onChange={() => void toggle(p)} /><span>{t.present}<span className="sr-only"> : {p.fullName}</span></span></label>
            ) : <span className="text-ink-soft">{p.status === 'completed' ? t.completed : format(t.lessonsDone, { done: p.lessonsDone, total: content.lessons.length })}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ContentsPage() {
  const d = useDict();
  const t = d.contents;
  const locale = useLocale();
  const { canWrite } = useSession();
  const { data, error, loading, reload } = useApi<{ items: AdminContent[] }>('/contents');
  const [editor, setEditor] = useState<{ content: AdminContent | null; form: Form } | null>(null);
  const [kind, setKind] = useState<ContentKind | ''>('');
  const [open, setOpen] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const edit = (content: AdminContent | null, form: Form) => {
    setSaved(false);
    setEditor({ content, form });
    window.scrollTo(0, 0);
  };
  const items = data?.items.filter((c) => !kind || c.kind === kind) ?? [];
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <LiveRegion>{saved && <div className="mb-4"><Notice tone="success">{t.saved}</Notice></div>}</LiveRegion>
      {!canWrite && <div className="mb-4"><Notice tone="info">{d.common.readOnly}</Notice></div>}
      {canWrite && !editor && (
        <div className="mb-5 flex flex-wrap gap-2">
          {CONTENT_KINDS.map((k) => <Button key={k} variant="secondary" onClick={() => edit(null, blank(k))} data-testid={`new-${k}`}><Plus className="size-4" aria-hidden="true" />{t.new[k]}</Button>)}
        </div>
      )}
      {editor && <Editor key={editor.content?.id ?? editor.form.kind} content={editor.content} initial={editor.form} onCancel={() => setEditor(null)} onDone={() => { setEditor(null); setSaved(true); reload(); }} />}
      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && data.items.length > 0 && (
        <div className="mb-4 max-w-xs">
          <Field id="c-kind" label={t.kindFilter}>
            <select id="c-kind" className={inputClass} value={kind} onChange={(e) => setKind(CONTENT_KINDS.find((k) => k === e.target.value) ?? '')}>
              <option value="">{d.common.all}</option>
              {CONTENT_KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
            </select>
          </Field>
        </div>
      )}
      {data && items.length === 0 && <EmptyState message={t.empty} />}
      <ul className="space-y-4" data-testid="contents-list">
        {items.map((c) => (
          <li key={c.id} className="rounded-2xl border border-line bg-white p-5 shadow-card" data-testid="content-item">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="info">{t.kinds[c.kind]}</Badge><Badge tone={statusTone[c.status]}>{t.statuses[c.status]}</Badge></div>
            <h2 className="mt-2 text-lg font-semibold">{c.titleFr}</h2>
            {c.startsAt && <p className="text-sm font-medium text-ink-soft">{formatDate(c.startsAt, locale, true)}</p>}
            <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{c.bodyFr}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {canWrite && <Button variant="secondary" onClick={() => edit(c, fromContent(c))} data-testid="content-edit"><Pencil className="size-4" aria-hidden="true" />{d.common.edit}<span className="sr-only"> {c.titleFr}</span></Button>}
              {canWrite && (c.kind === 'training' || c.kind === 'event') && (
                <Button variant="ghost" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)} data-testid="content-participants"><Users className="size-4" aria-hidden="true" />{format(t.participants, { count: c.participants })}</Button>
              )}
            </div>
            {open === c.id && <Participants content={c} />}
          </li>
        ))}
      </ul>
    </>
  );
}
