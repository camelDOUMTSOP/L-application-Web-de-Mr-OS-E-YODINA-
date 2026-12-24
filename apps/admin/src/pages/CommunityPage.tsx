import { useState } from 'react';
import { Link } from 'react-router';
import type { AdminPost } from '@yodina/shared';
import { format, useDict, useLocale } from '../i18n';
import { patchJson } from '../lib/api';
import { formatDate } from '../lib/format';
import { useApi } from '../lib/useApi';
import { Badge, Button, EmptyState, ErrorBox, LiveRegion, Loading, Notice, PageHeader, linkButtonClass } from '../components/ui';

export default function CommunityPage() {
  const d = useDict();
  const t = d.community;
  const locale = useLocale();
  const [reported, setReported] = useState(false);
  const { data, error, loading, reload } = useApi<{ items: AdminPost[] }>(`/community${reported ? '?reported=1' : ''}`);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const set = async (id: string, status: 'visible' | 'hidden') => {
    setBusy(true);
    try {
      await patchJson(`/community/${id}`, { status });
      setFeedback({ tone: 'success', text: t.done });
      reload();
    } catch {
      setFeedback({ tone: 'error', text: d.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <LiveRegion>{feedback && <div className="mb-4"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}</LiveRegion>
      <label className="mb-4 flex min-h-11 w-fit items-center gap-3 font-semibold text-navy">
        <input type="checkbox" className="size-5 accent-navy" checked={reported} onChange={(e) => setReported(e.target.checked)} data-testid="reported-only" />
        {t.reportedOnly}
      </label>
      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data?.items.length === 0 && <EmptyState message={reported ? t.emptyReported : t.empty} />}
      <ul className="space-y-4" data-testid="posts-list">
        {data?.items.map((p) => (
          <li key={p.id} className="rounded-2xl border border-line bg-white p-5 shadow-card" data-testid="post-item">
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <strong className="text-navy">{p.fullName}</strong>
              {p.displayName && <span>({p.displayName})</span>}
              <span>{formatDate(p.createdAt, locale, true)}</span>
              {p.isReply && <Badge>{t.reply}</Badge>}
              {p.status === 'hidden' && <Badge tone="bad">{t.hidden}</Badge>}
              {p.reports > 0 && <Badge tone="warn">{format(t.reports, { count: p.reports })}</Badge>}
              {p.communityBlocked && <Badge tone="bad">{t.blocked}</Badge>}
            </p>
            <p className="mt-2 whitespace-pre-wrap break-words">{p.body}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.status === 'visible' && <Button variant="secondary" disabled={busy} onClick={() => void set(p.id, 'hidden')} data-testid="post-hide">{t.hide}</Button>}
              {(p.status === 'hidden' || p.reports > 0) && <Button variant="secondary" disabled={busy} onClick={() => void set(p.id, 'visible')}>{p.status === 'hidden' ? t.show : t.keep}</Button>}
              <Link className={linkButtonClass} to={`/members/${p.memberId}`}>{t.member}</Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
