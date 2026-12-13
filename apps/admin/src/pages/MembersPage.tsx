import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Download, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  MEMBER_STATUSES,
  PROFESSIONS,
  PROGRAMS,
  REPRESENTATION_STATUSES,
  type AdminMemberSummary,
  type AdminStats,
  type Paginated,
} from '@yodina/shared';
import { format, label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { downloadFile, toQuery } from '../lib/api';
import { countryName, formatDate, todayStamp } from '../lib/format';
import { useSession } from '../session';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBox,
  Field,
  Loading,
  LiveRegion,
  Notice,
  PageHeader,
  Pagination,
  inputClass,
  memberStatusTone,
  representationTone,
} from '../components/ui';

const PAGE_SIZE = 25;
const FILTER_KEYS = ['country', 'city', 'profession', 'program', 'status', 'representation', 'from', 'to'] as const;

export default function MembersPage() {
  const d = useDict();
  const locale = useLocale();
  const { canWrite } = useSession();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [showFilters, setShowFilters] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'ok' | 'error'>('idle');

  const filters = useMemo(() => {
    const f: Record<string, string> = {};
    for (const k of ['q', ...FILTER_KEYS]) {
      const v = params.get(k);
      if (v) f[k] = v;
    }
    return f;
  }, [params]);
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);

  const update = (patch: Record<string, string>, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (resetPage) next.delete('page');
    setParams(next, { replace: true });
  };

  // Recherche avec debounce.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onSearch = (value: string) => {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() }), 350);
  };

  const path = `/members${toQuery({ ...filters, page, pageSize: PAGE_SIZE })}`;
  const { data, error, loading, reload } = useApi<Paginated<AdminMemberSummary>>(path);
  const stats = useApi<AdminStats>('/stats');
  const countries = useMemo(
    () =>
      (stats.data?.byCountry ?? [])
        .map((c) => ({ code: c.key, name: countryName(c.key, locale) }))
        .sort((a, b) => a.name.localeCompare(b.name, locale)),
    [stats.data, locale],
  );

  const activeCount = Object.keys(filters).filter((k) => k !== 'q').length;
  const hasFilters = Object.keys(filters).length > 0;
  const reset = () => {
    clearTimeout(timer.current);
    setQ('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const exportCsv = async () => {
    setExportState('busy');
    try {
      await downloadFile(`/members/export.csv${toQuery(filters)}`, `yodina-membres-${todayStamp()}.csv`);
      setExportState('ok');
    } catch {
      setExportState('error');
    }
  };

  const select = (id: string, text: string, key: string, options: { value: string; text: string }[]) => (
    <Field id={id} label={text}>
      <select id={id} className={inputClass} value={params.get(key) ?? ''} onChange={(e) => update({ [key]: e.target.value })} data-testid={`filter-${key}`}>
        <option value="">{d.common.all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.text}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <>
      <PageHeader
        title={d.members.title}
        intro={d.members.intro}
        actions={
          canWrite && (
            <Button variant="secondary" onClick={exportCsv} disabled={exportState === 'busy'} data-testid="export-csv">
              <Download className="size-4" aria-hidden="true" />
              {exportState === 'busy' ? d.members.exporting : d.members.export}
            </Button>
          )
        }
      />
      <LiveRegion>
        {exportState === 'ok' && <Notice tone="success">{d.members.exportOk}</Notice>}
        {exportState === 'error' && <Notice tone="error">{d.members.exportError}</Notice>}
      </LiveRegion>

      <form
        role="search"
        aria-label={d.members.filters}
        onSubmit={(e) => e.preventDefault()}
        className="my-4 rounded-2xl border border-line bg-white p-4 shadow-card"
      >
        <Field id="f-q" label={d.members.search}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              id="f-q"
              type="search"
              className={`${inputClass} pl-10`}
              placeholder={d.members.searchPlaceholder}
              value={q}
              onChange={(e) => onSearch(e.target.value)}
              maxLength={100}
              data-testid="filter-q"
            />
          </div>
        </Field>
        <Button variant="secondary" className="mt-4 md:hidden" aria-expanded={showFilters} aria-controls="more-filters" onClick={() => setShowFilters((v) => !v)} data-testid="filters-toggle">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          {d.members.filters}
          {activeCount > 0 ? ` (${activeCount})` : ''}
        </Button>
        <div id="more-filters" className={`mt-4 gap-4 sm:grid-cols-2 md:grid lg:grid-cols-4 ${showFilters ? 'grid' : 'hidden'}`}>
          {select('f-country', d.members.country, 'country', countries.map((c) => ({ value: c.code, text: c.name })))}
          <Field id="f-city" label={d.members.city}>
            <input
              id="f-city"
              type="search"
              className={inputClass}
              maxLength={100}
              defaultValue={params.get('city') ?? ''}
              key={`city-${params.get('city') ?? ''}`}
              onBlur={(e) => update({ city: e.target.value.trim() })}
              onKeyDown={(e) => { if (e.key === 'Enter') update({ city: e.currentTarget.value.trim() }); }}
              data-testid="filter-city"
            />
          </Field>
          {select('f-profession', d.members.profession, 'profession', PROFESSIONS.map((p) => ({ value: p, text: label(d.codes.profession, p) })))}
          {select('f-program', d.members.program, 'program', PROGRAMS.map((p) => ({ value: p, text: label(d.codes.program, p) })))}
          {select('f-status', d.members.status, 'status', MEMBER_STATUSES.map((s) => ({ value: s, text: label(d.codes.memberStatus, s) })))}
          {select('f-rep', d.members.representation, 'representation', REPRESENTATION_STATUSES.map((s) => ({ value: s, text: label(d.codes.representationStatus, s) })))}
          <Field id="f-from" label={d.members.from}>
            <input id="f-from" type="date" className={inputClass} value={params.get('from') ?? ''} max={params.get('to') ?? undefined} onChange={(e) => update({ from: e.target.value })} data-testid="filter-from" />
          </Field>
          <Field id="f-to" label={d.members.to}>
            <input id="f-to" type="date" className={inputClass} value={params.get('to') ?? ''} min={params.get('from') ?? undefined} onChange={(e) => update({ to: e.target.value })} data-testid="filter-to" />
          </Field>
          {hasFilters && (
            <div className="flex items-end">
              <Button variant="ghost" onClick={reset} data-testid="filters-reset">
                <X className="size-4" aria-hidden="true" />
                {d.members.reset}
              </Button>
            </div>
          )}
        </div>
      </form>

      <p className="mb-3 text-sm text-ink-soft" aria-live="polite" data-testid="result-count">
        {data ? format(d.common.results, { count: data.total }) : ''}
      </p>

      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && data.items.length === 0 && <EmptyState message={d.members.empty} />}
      {data && data.items.length > 0 && (
        <div className={loading ? 'opacity-60 transition-opacity' : ''} aria-busy={loading}>
          {/* Tableau (≥ md) */}
          <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-card md:block">
            <table className="w-full text-left text-sm" data-testid="members-table">
              <caption className="sr-only">{d.members.tableCaption}</caption>
              <thead className="bg-navy-50 text-navy">
                <tr>
                  {[d.members.columns.member, d.members.columns.location, d.members.columns.profession, d.members.columns.status, d.members.columns.representation, d.members.columns.date].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((m) => (
                  <tr key={m.id} className="hover:bg-navy-50/60" data-testid="member-row">
                    <td className="px-4 py-3">
                      <Link to={`/members/${m.id}`} className="inline-flex min-h-11 flex-col justify-center font-semibold text-navy underline-offset-2 hover:underline" aria-label={format(d.members.open, { name: m.fullName })}>
                        <span>{m.fullName}</span>
                        <span className="text-xs font-normal text-ink-soft">
                          {m.memberCode} · {m.email}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {countryName(m.country, locale)}
                      <span className="block text-xs text-ink-soft">{m.city}</span>
                    </td>
                    <td className="px-4 py-3">{label(d.codes.profession, m.profession)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={memberStatusTone(m.status)}>{label(d.codes.memberStatus, m.status)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={representationTone(m.representationStatus)}>{label(d.codes.representationStatus, m.representationStatus)}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <time dateTime={m.createdAt}>{formatDate(m.createdAt, locale)}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cartes (mobile) */}
          <ul className="space-y-3 md:hidden" data-testid="members-cards">
            {data.items.map((m) => (
              <li key={m.id}>
                <Link to={`/members/${m.id}`} className="block rounded-2xl border border-line bg-white p-4 shadow-card" aria-label={format(d.members.open, { name: m.fullName })}>
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy">{m.fullName}</span>
                      <span className="block truncate text-xs text-ink-soft">
                        {m.memberCode} · {m.email}
                      </span>
                    </span>
                    <Badge tone={memberStatusTone(m.status)}>{label(d.codes.memberStatus, m.status)}</Badge>
                  </span>
                  <span className="mt-2 block text-sm text-ink-soft">
                    {countryName(m.country, locale)}, {m.city} · {label(d.codes.profession, m.profession)}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <Badge tone={representationTone(m.representationStatus)}>{label(d.codes.representationStatus, m.representationStatus)}</Badge>
                    <time dateTime={m.createdAt}>{formatDate(m.createdAt, locale)}</time>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onChange={(p) => {
              update({ page: String(p) }, false);
              window.scrollTo({ top: 0 });
            }}
          />
        </div>
      )}
    </>
  );
}
