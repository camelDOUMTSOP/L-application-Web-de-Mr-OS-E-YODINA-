import { useSearchParams } from 'react-router';
import type { AuditLogEntry, Paginated } from '@yodina/shared';
import { label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { toQuery } from '../lib/api';
import { formatDate } from '../lib/format';
import { useSession } from '../session';
import { DeniedScreen } from '../components/Denied';
import { EmptyState, ErrorBox, Loading, PageHeader, Pagination } from '../components/ui';

const PAGE_SIZE = 50;

function Details({ meta }: { meta: Record<string, unknown> | null }) {
  const d = useDict();
  const entries = meta ? Object.entries(meta) : [];
  if (entries.length === 0) return <span className="text-ink-soft">{d.common.none}</span>;
  const show = (v: unknown) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v));
  return (
    <dl className="space-y-0.5">
      {entries.map(([k, v]) => (
        <div key={k} className="flex flex-wrap gap-x-1.5">
          <dt className="font-semibold text-navy">{k} :</dt>
          <dd className="break-all">{show(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AuditPage() {
  const d = useDict();
  const locale = useLocale();
  const { isOwner } = useSession();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
  const { data, error, loading, reload } = useApi<Paginated<AuditLogEntry>>(isOwner ? `/audit${toQuery({ page, pageSize: PAGE_SIZE })}` : null);

  if (!isOwner) return <DeniedScreen variant="owner" />;
  return (
    <>
      <PageHeader title={d.audit.title} intro={d.audit.intro} />
      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && data.items.length === 0 && <EmptyState message={d.audit.empty} />}
      {data && data.items.length > 0 && (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-card md:block">
            <table className="w-full text-left text-sm" data-testid="audit-table">
              <caption className="sr-only">{d.audit.tableCaption}</caption>
              <thead className="bg-navy-50 text-navy">
                <tr>
                  {Object.values(d.audit.columns).map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line align-top">
                {data.items.map((e) => (
                  <tr key={e.id} data-testid="audit-row">
                    <td className="whitespace-nowrap px-4 py-3">
                      <time dateTime={e.createdAt}>{formatDate(e.createdAt, locale, true)}</time>
                    </td>
                    <td className="px-4 py-3">{e.actorEmail}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{label(d.audit.actions, e.action)}</span>
                      {d.audit.actions[e.action] && <span className="block font-mono text-xs text-ink-soft">{e.action}</span>}
                    </td>
                    <td className="px-4 py-3">
                      {e.entityType}
                      {e.entityId && <span className="block max-w-40 truncate font-mono text-xs text-ink-soft" title={e.entityId}>{e.entityId}</span>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <Details meta={e.metadata} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {data.items.map((e) => (
              <li key={e.id} className="rounded-2xl border border-line bg-white p-4 text-sm shadow-card">
                <p className="font-semibold text-navy">{label(d.audit.actions, e.action)}</p>
                <p className="text-ink-soft">
                  <time dateTime={e.createdAt}>{formatDate(e.createdAt, locale, true)}</time> · {e.actorEmail}
                </p>
                <p className="mt-1">
                  {e.entityType}
                  {e.entityId && <span className="ml-1 break-all font-mono text-xs text-ink-soft">{e.entityId}</span>}
                </p>
                <div className="mt-2 text-xs">
                  <Details meta={e.metadata} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})} />
        </>
      )}
    </>
  );
}
