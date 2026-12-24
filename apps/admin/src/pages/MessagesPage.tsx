import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronDown, Mail } from 'lucide-react';
import { CONTACT_STATUSES, type AdminContactMessage, type ContactStatus, type Paginated } from '@yodina/shared';
import { format, label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { ApiError, patchJson, postJson, toQuery } from '../lib/api';
import { formatDate } from '../lib/format';
import { useSession } from '../session';
import { Badge, Button, EmptyState, ErrorBox, Field, inputClass, Loading, LiveRegion, Notice, PageHeader, Pagination, contactTone, linkButtonClass } from '../components/ui';

const PAGE_SIZE = 20;

/** Message envoyé depuis l'espace membre : la réponse s'affiche dans son espace et part par e-mail. */
function ReplyBox({ message, canWrite, onSaved }: { message: AdminContactMessage; canWrite: boolean; onSaved: (m: AdminContactMessage) => void }) {
  const d = useDict();
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      onSaved(await postJson<AdminContactMessage>(`/messages/${message.id}/reply`, { reply }));
      setReply('');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-4 space-y-3">
      {message.reply && <p className="whitespace-pre-wrap break-words rounded-xl border border-line p-4 text-sm" data-testid="message-reply"><strong className="text-navy">{d.messages.replySent}</strong><br />{message.reply}</p>}
      {canWrite && (
        <>
          <Field id={`reply-${message.id}`} label={message.reply ? d.messages.replyAgain : d.messages.replyInSpace} help={d.messages.replyHelp} error={failed ? d.common.errorGeneric : undefined}>
            <textarea id={`reply-${message.id}`} rows={4} maxLength={3000} className={inputClass} value={reply} onChange={(e) => setReply(e.target.value)} data-testid="reply-text" />
          </Field>
          <Button disabled={busy || reply.trim().length < 2} onClick={() => void send()} data-testid="reply-send">{d.messages.replySend}</Button>
        </>
      )}
    </div>
  );
}

export default function MessagesPage() {
  const d = useDict();
  const locale = useLocale();
  const { canWrite, refreshUnread } = useSession();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
  const { data, error, loading, reload } = useApi<Paginated<AdminContactMessage>>(`/messages${toQuery({ page, pageSize: PAGE_SIZE })}`);
  const [items, setItems] = useState<AdminContactMessage[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (data) setItems(data.items);
  }, [data]);

  const setStatus = async (id: string, status: ContactStatus) => {
    setBusy(id);
    setFeedback(null);
    try {
      const updated = await patchJson<AdminContactMessage>(`/messages/${id}`, { status });
      setItems((list) => list.map((m) => (m.id === id ? { ...m, ...updated } : m)));
      setFeedback({ tone: 'success', text: d.messages.updated });
      refreshUnread();
    } catch (e) {
      setFeedback({ tone: 'error', text: e instanceof ApiError && e.status === 403 ? d.common.errorForbidden : d.common.errorGeneric });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader title={d.messages.title} intro={d.messages.intro} />
      <LiveRegion>{feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}</LiveRegion>
      {!canWrite && <div className="mb-3"><Notice tone="info">{d.common.readOnly}</Notice></div>}
      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && items.length === 0 && <EmptyState message={d.messages.empty} />}
      {items.length > 0 && (
        <ul className="mt-4 space-y-3" aria-label={d.messages.list} data-testid="messages-list">
          {items.map((m) => {
            const open = openId === m.id;
            const unread = m.status === 'new';
            return (
              <li key={m.id} className={`rounded-2xl border bg-white shadow-card ${unread ? 'border-sky-700/50' : 'border-line'}`} data-testid="message-item">
                <h2 className="text-base">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`msg-${m.id}`}
                    onClick={() => setOpenId(open ? null : m.id)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl p-4 text-left"
                  >
                    <Mail className={`size-5 shrink-0 ${unread ? 'text-sky-700' : 'text-ink-soft'}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate font-sans text-ink ${unread ? 'font-bold' : 'font-medium'}`}>{m.subject}</span>
                      <span className="block truncate text-sm font-normal text-ink-soft">
                        {m.name} · {formatDate(m.createdAt, locale, true)}
                      </span>
                    </span>
                    <Badge tone={contactTone(m.status)}>{label(d.codes.contactStatus, m.status)}</Badge>
                    <ChevronDown className={`size-5 shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                </h2>
                {open && (
                  <div id={`msg-${m.id}`} className="border-t border-line p-4">
                    <dl className="grid gap-1 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="font-semibold text-navy">{d.messages.from}</dt>
                        <dd>
                          {m.name} · <a className="text-sky-700 underline" href={`mailto:${m.email}`}>{m.email}</a>
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-navy">{d.messages.language}</dt>
                        <dd>{label(d.codes.locale, m.locale)}</dd>
                      </div>
                    </dl>
                    <p className="mt-1 text-xs text-ink-soft">{format(d.messages.receivedOn, { date: formatDate(m.createdAt, locale, true) })}</p>
                    <p className="mt-4 whitespace-pre-wrap break-words rounded-xl bg-mist p-4 text-sm text-ink" data-testid="message-body">
                      {m.message}
                    </p>
                    {m.memberId && <ReplyBox message={m} canWrite={canWrite} onSaved={(u) => { setItems((list) => list.map((x) => (x.id === u.id ? u : x))); refreshUnread(); }} />}
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <a className={linkButtonClass} href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`}>
                        {d.messages.reply}
                      </a>
                      {canWrite && (
                        <>
                          <span className="text-sm font-semibold text-navy">{d.messages.markAs}</span>
                          {CONTACT_STATUSES.filter((s) => s !== m.status).map((s) => (
                            <Button key={s} variant="secondary" disabled={busy === m.id} onClick={() => setStatus(m.id, s)} data-testid={`msg-set-${s}`}>
                              {label(d.codes.contactStatus, s)}
                            </Button>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={(p) => {
            setParams(p > 1 ? { page: String(p) } : {});
            setOpenId(null);
          }}
        />
      )}
    </>
  );
}
