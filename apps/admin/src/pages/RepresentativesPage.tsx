import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { COUNTRY_CODES, REPRESENTATIVE_STATUSES, REPRESENTATIVE_TERMS, representativeSchema, type AdminRepresentatives, type RepresentativeData, type RepresentativeStatus } from '@yodina/shared';
import { format, useDict, useLocale } from '../i18n';
import { ApiError, postJson, putJson } from '../lib/api';
import { countryName, formatDate } from '../lib/format';
import { useApi } from '../lib/useApi';
import { Badge, Button, Card, EmptyState, ErrorBox, Field, LiveRegion, Loading, Notice, PageHeader, inputClass, type Tone } from '../components/ui';

const tone: Record<RepresentativeStatus, Tone> = { active: 'good', suspended: 'warn', ended: 'neutral' };
const today = () => new Date().toISOString().slice(0, 10);
const endOfMandate = (start: string) => {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + REPRESENTATIVE_TERMS.mandateYears);
  return d.toISOString().slice(0, 10);
};

function Editor({ memberId, name, initial, onDone, onCancel }: { memberId: string; name: string; initial: RepresentativeData; onDone: (r: AdminRepresentatives) => void; onCancel: () => void }) {
  const d = useDict();
  const t = d.representatives;
  const locale = useLocale();
  const [f, setF] = useState({ ...initial, city: initial.city ?? '' });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const countries = useMemo(() => COUNTRY_CODES.map((c) => ({ code: c, name: countryName(c, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale)), [locale]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!representativeSchema.safeParse(f).success) return setError(t.invalid);
    setSaving(true);
    setError(null);
    try {
      onDone(await putJson<AdminRepresentatives>(`/representatives/${memberId}`, f));
    } catch (x) {
      setError(x instanceof ApiError && x.status === 409 ? t.notApproved : x instanceof ApiError && x.status === 400 ? t.invalid : d.common.errorGeneric);
      setSaving(false);
    }
  };
  return (
    <Card aria-labelledby="rep-form" className="mb-6" data-testid="rep-form">
      <h2 id="rep-form" className="mb-4 text-xl font-semibold">{name}</h2>
      <form onSubmit={(e) => void save(e)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="rep-country" label={t.country}><select id="rep-country" className={inputClass} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })}>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
          <Field id="rep-city" label={t.city}><input id="rep-city" className={inputClass} maxLength={100} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} data-testid="rep-city" /></Field>
          <Field id="rep-start" label={t.startsOn}><input id="rep-start" type="date" className={inputClass} value={f.startsOn} onChange={(e) => setF({ ...f, startsOn: e.target.value, endsOn: e.target.value ? endOfMandate(e.target.value) : f.endsOn })} /></Field>
          <Field id="rep-end" label={t.endsOn}><input id="rep-end" type="date" className={inputClass} value={f.endsOn} onChange={(e) => setF({ ...f, endsOn: e.target.value })} /></Field>
          <Field id="rep-status" label={t.status}><select id="rep-status" className={inputClass} value={f.status} onChange={(e) => setF({ ...f, status: REPRESENTATIVE_STATUSES.find((s) => s === e.target.value) ?? 'active' })}>{REPRESENTATIVE_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}</select></Field>
        </div>
        <div role="alert">{error && <Notice tone="error">{error}</Notice>}</div>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving} data-testid="rep-save">{t.save}</Button><Button variant="secondary" onClick={onCancel}>{d.common.cancel}</Button></div>
      </form>
    </Card>
  );
}

export default function RepresentativesPage() {
  const d = useDict();
  const t = d.representatives;
  const locale = useLocale();
  const { data: loaded, error, loading, reload } = useApi<AdminRepresentatives>('/representatives');
  const [data, setData] = useState<AdminRepresentatives | null>(null);
  const [editor, setEditor] = useState<{ memberId: string; name: string; initial: RepresentativeData } | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  useEffect(() => { if (loaded) setData(loaded); }, [loaded]);
  const edit = (memberId: string, name: string, initial: RepresentativeData) => {
    setFeedback(null);
    setEditor({ memberId, name, initial });
    window.scrollTo(0, 0);
  };
  const markRead = async (id: string) => {
    try {
      setData(await postJson<AdminRepresentatives>(`/representative-reports/${id}/reviewed`, {}));
    } catch {
      setFeedback({ tone: 'error', text: d.common.errorGeneric });
    }
  };
  const month = (ym: string) => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${ym}-01T00:00:00Z`));
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <LiveRegion>{feedback && <div className="mb-4"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}</LiveRegion>
      {editor && <Editor key={editor.memberId} {...editor} onCancel={() => setEditor(null)} onDone={(r) => { setData(r); setEditor(null); setFeedback({ tone: 'success', text: t.saved }); }} />}
      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && data.toAssign.length > 0 && (
        <Card aria-labelledby="rep-assign" className="mb-6">
          <h2 id="rep-assign" className="text-lg font-semibold">{t.toAssign}</h2>
          <ul className="mt-2 divide-y divide-line">
            {data.toAssign.map((m) => (
              <li key={m.memberId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><Link className="font-semibold text-sky-700 underline" to={`/members/${m.memberId}`}>{m.fullName}</Link> <span className="text-sm text-ink-soft">{m.city}, {countryName(m.country, locale)}</span></span>
                <Button onClick={() => edit(m.memberId, m.fullName, { country: m.country, city: m.city, status: 'active', startsOn: today(), endsOn: endOfMandate(today()) })} data-testid="rep-assign">{t.assign}</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {data && <h2 className="mb-3 text-lg font-semibold">{t.list}</h2>}
      {data?.items.length === 0 && <EmptyState message={t.empty} />}
      <ul className="space-y-4" data-testid="reps-list">
        {data?.items.map((r) => (
          <li key={r.memberId} className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold"><Link className="underline-offset-4 hover:underline" to={`/members/${r.memberId}`}>{r.fullName}</Link></h3>
                <p className="text-sm text-ink-soft">{r.city ?? t.wholeCountry}, {countryName(r.country, locale)} · {formatDate(r.startsOn, locale)} – {formatDate(r.endsOn, locale)}</p>
              </div>
              <Badge tone={tone[r.status]}>{t.statuses[r.status]}</Badge>
            </div>
            <Button variant="secondary" className="mt-3" onClick={() => edit(r.memberId, r.fullName, r)}>{d.common.edit}<span className="sr-only"> {r.fullName}</span></Button>
            <h4 className="mt-4 font-sans font-semibold text-navy">{t.reports}</h4>
            {r.reports.length === 0 && <p className="text-sm text-ink-soft">{t.noReports}</p>}
            <ul className="divide-y divide-line">
              {r.reports.map((x) => (
                <li key={x.id} className="py-3 text-sm" data-testid="rep-report">
                  <p className="font-semibold text-navy">{month(x.month)} · {format(t.participants, { count: x.participants })}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words">{x.activities}</p>
                  {x.needs && <p className="mt-1 whitespace-pre-wrap break-words"><strong>{t.needs} :</strong> {x.needs}</p>}
                  {x.reviewedAt ? <Badge tone="good">{t.read}</Badge> : <Button variant="secondary" className="mt-2" onClick={() => void markRead(x.id)}>{t.markRead}</Button>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
