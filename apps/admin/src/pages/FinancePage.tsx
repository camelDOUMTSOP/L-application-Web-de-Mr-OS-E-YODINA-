import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Download } from 'lucide-react';
import {
  CURRENCIES,
  PAYMENT_STATUSES,
  installmentAmounts,
  type AdminOffer,
  type AdminTransaction,
  type Currency,
  type FinanceSummary,
  type Paginated,
} from '@yodina/shared';
import { format, label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { ApiError, downloadFile, patchJson, postJson, toQuery } from '../lib/api';
import { formatDate, formatMoney, parseMoney, todayStamp } from '../lib/format';
import { useSession } from '../session';
import { DeniedScreen } from '../components/Denied';
import {
  Badge, Button, Card, EmptyState, ErrorBox, Field, LiveRegion, Loading, Notice, PageHeader, Pagination, inputClass, installmentTone, paymentTone,
} from '../components/ui';

const PAGE_SIZE = 25;
type Feedback = { tone: 'success' | 'error'; text: string } | null;

/** Prix et ouverture du mandat de représentant (propriétaire uniquement). */
function OfferCard({ offer, ready, onSaved }: { offer: AdminOffer; ready: boolean; onSaved: (f: Feedback) => void }) {
  const d = useDict();
  const locale = useLocale();
  const t = d.finance.offer;
  const { isOwner } = useSession();
  const [price, setPrice] = useState(offer.amountMinor === null ? '' : String(offer.amountMinor / 100));
  const [currency, setCurrency] = useState<Currency | ''>(offer.currency ?? '');
  const [enabled, setEnabled] = useState(offer.enabled);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const total = parseMoney(price);
  const [first, second] = installmentAmounts(total ?? 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amountMinor = price.trim() === '' ? null : parseMoney(price);
    if (price.trim() !== '' && amountMinor === null) return setError(t.priceInvalid);
    if ((amountMinor === null) !== (currency === '')) return setError(t.both);
    setError(null);
    setBusy(true);
    try {
      await patchJson(`/finance/offers/${offer.code}`, { amountMinor, currency: currency || null, enabled });
      onSaved({ tone: 'success', text: d.common.saved });
    } catch (err) {
      onSaved({ tone: 'error', text: err instanceof ApiError && err.status === 409 ? t.notReady : d.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card aria-labelledby="offer-title" data-testid="offer-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="offer-title" className="text-lg font-semibold">{t.title}</h2>
        <Badge tone={offer.enabled ? 'good' : 'neutral'}>{offer.enabled ? t.open : t.closed}</Badge>
      </div>
      <p className="mt-1 text-sm text-ink-soft">{t.intro}</p>
      {!isOwner ? (
        <p className="mt-3 font-semibold text-navy">
          {offer.amountMinor !== null && offer.currency ? formatMoney(offer.amountMinor, offer.currency, locale) : t.noPrice}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="offer-price" label={t.price} error={error ?? undefined}>
              <input
                id="offer-price" data-testid="offer-price" inputMode="decimal" autoComplete="off" className={inputClass} value={price}
                onChange={(e) => setPrice(e.target.value)} aria-invalid={error !== null} aria-describedby={error ? 'offer-price-err' : undefined}
              />
            </Field>
            <Field id="offer-currency" label={t.currency}>
              <select id="offer-currency" data-testid="offer-currency" className={inputClass} value={currency} onChange={(e) => setCurrency(e.target.value as Currency | '')}>
                <option value="">{d.common.none}</option>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          {total !== null && currency && (
            <p className="text-sm text-ink-soft" data-testid="offer-installments">
              {format(t.installments, { first: formatMoney(first, currency, locale), second: formatMoney(second, currency, locale) })}
            </p>
          )}
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input
              type="checkbox" className="size-5 accent-navy" data-testid="offer-enabled" checked={enabled}
              disabled={!ready && !enabled} onChange={(e) => setEnabled(e.target.checked)}
            />
            {t.enable}
          </label>
          {!ready && <p className="text-sm text-ink-soft">{t.notReady}</p>}
          <Button type="submit" disabled={busy} data-testid="offer-save">{d.common.save}</Button>
        </form>
      )}
    </Card>
  );
}

function RefundForm({ tx, onDone, onCancel }: { tx: AdminTransaction & { paymentId: string }; onDone: (f: Feedback) => void; onCancel: () => void }) {
  const d = useDict();
  const locale = useLocale();
  const t = d.finance.refund;
  const [amount, setAmount] = useState(String(tx.amountMinor / 100));
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; reason?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amountMinor = parseMoney(amount);
    const errs: typeof errors = {};
    if (!amountMinor || amountMinor > (tx.chargedMinor ?? 0)) errs.amount = t.amountInvalid;
    if (reason.trim().length < 3) errs.reason = t.reasonRequired;
    setErrors(errs);
    if (errs.amount || errs.reason) return;
    setBusy(true);
    try {
      await postJson(`/finance/payments/${tx.paymentId}/refund`, { amountMinor, reason: reason.trim() });
      onDone({ tone: 'success', text: t.done });
    } catch (err) {
      onDone({ tone: 'error', text: err instanceof ApiError && err.status === 409 ? t.already : d.common.errorGeneric });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-4 space-y-4 rounded-xl bg-mist p-4" data-testid="refund-form">
      <Notice tone="warn">{t.warning}</Notice>
      <Field id="refund-amount" label={format(t.amount, { currency: tx.currency })} help={format(t.max, { max: formatMoney(tx.chargedMinor ?? 0, tx.currency, locale) })} error={errors.amount}>
        <input id="refund-amount" autoFocus inputMode="decimal" className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!!errors.amount} />
      </Field>
      <Field id="refund-reason" label={t.reason} error={errors.reason}>
        <input id="refund-reason" maxLength={300} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!errors.reason} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger" disabled={busy}>{t.submit}</Button>
        <Button variant="secondary" onClick={onCancel}>{d.common.cancel}</Button>
      </div>
    </form>
  );
}

export default function FinancePage() {
  const d = useDict();
  const locale = useLocale();
  const t = d.finance;
  const { canWrite, isOwner } = useSession();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
  const filters = { status: params.get('status') ?? '', from: params.get('from') ?? '', to: params.get('to') ?? '' };
  const summary = useApi<FinanceSummary>(canWrite ? '/finance' : null);
  const list = useApi<Paginated<AdminTransaction>>(canWrite ? `/finance/transactions${toQuery({ ...filters, page, pageSize: PAGE_SIZE })}` : null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [refunding, setRefunding] = useState<string | null>(null);

  if (!canWrite) return <DeniedScreen variant="manager" />;

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next, { replace: true });
  };
  const refresh = (f: Feedback) => {
    setFeedback(f);
    setRefunding(null);
    summary.reload();
    list.reload();
  };
  const exportCsv = () =>
    downloadFile(`/finance/export.csv${toQuery(filters)}`, `yodina-finances-${todayStamp()}.csv`).catch(() =>
      setFeedback({ tone: 'error', text: d.common.errorGeneric }),
    );

  const s = summary.data;
  const money = (v: number | null, c: string) => (v === null ? d.common.none : formatMoney(v, c, locale));

  return (
    <>
      <PageHeader
        title={t.title}
        intro={t.intro}
        actions={
          <Button variant="secondary" onClick={exportCsv} data-testid="finance-export">
            <Download className="size-4" aria-hidden="true" />
            {t.export}
          </Button>
        }
      />
      <LiveRegion>{feedback && <div className="mb-4"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}</LiveRegion>

      {summary.loading && !s && <Loading />}
      {summary.error && !s && <ErrorBox error={summary.error} onRetry={summary.reload} />}
      {s && (
        <div className="space-y-6">
          {!s.providerReady && <Notice tone="info">{t.providerMissing}</Notice>}
          {s.notificationsToCheck > 0 && <Notice tone="warn">{format(t.toCheck, { count: s.notificationsToCheck })}</Notice>}

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label={t.countsLabel} data-testid="finance-counts">
            {PAYMENT_STATUSES.map((st) => (
              <li key={st} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                <p className="text-sm text-ink-soft">{label(d.codes.paymentStatus, st)}</p>
                <p className="mt-1 text-2xl font-semibold text-navy">{s.counts[st]}</p>
              </li>
            ))}
          </ul>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card aria-labelledby="totals-title">
              <h2 id="totals-title" className="text-lg font-semibold">{t.totals.title}</h2>
              {s.totals.length === 0 && <p className="mt-3 text-ink-soft">{t.totals.empty}</p>}
              {s.totals.map((c) => (
                <dl key={c.currency} className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
                  {(
                    [
                      [t.totals.net, c.netMinor],
                      [t.totals.charged, c.chargedMinor],
                      [t.totals.fee, c.feeMinor],
                      [t.totals.refunded, c.refundedMinor],
                    ] as const
                  ).map(([name, value], i) => (
                    <div key={name} className={`flex justify-between gap-4 ${i === 0 ? 'text-base font-semibold text-navy' : ''}`}>
                      <dt>{name}</dt>
                      <dd>{money(value, c.currency)}</dd>
                    </div>
                  ))}
                </dl>
              ))}
            </Card>
            {s.offers.map((o) => (
              <OfferCard key={`${o.code}-${o.updatedAt}`} offer={o} ready={s.providerReady} onSaved={refresh} />
            ))}
          </div>

          <Card aria-labelledby="representatives-title" data-testid="representatives">
            <h2 id="representatives-title" className="text-lg font-semibold">{t.representatives.title}</h2>
            {s.representatives.length === 0 && <p className="mt-3 text-ink-soft">{t.representatives.empty}</p>}
            <ul className="mt-2 divide-y divide-line">
              {s.representatives.map((r) => {
                const date = (iso: string) => ({ date: formatDate(iso, locale) });
                const next = {
                  complete: format(t.representatives.second, date(r.secondPaidAt ?? '')),
                  waiting: format(t.representatives.due, date(r.dueAt)),
                  grace: format(t.representatives.grace, date(r.graceEndsAt)),
                  overdue: format(t.representatives.overdue, date(r.graceEndsAt)),
                }[r.state];
                return (
                  <li key={r.memberId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link to={`/members/${r.memberId}`} className="inline-flex min-h-11 items-center font-semibold text-navy underline underline-offset-4">
                        {r.memberName}
                      </Link>
                      <p className="text-sm text-ink-soft">{format(t.representatives.first, date(r.firstPaidAt))} · {next}</p>
                    </div>
                    <Badge tone={installmentTone(r.state)}>{t.representatives.states[r.state]}</Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}

      <h2 className="mb-3 mt-10 text-xl font-semibold">{t.transactions}</h2>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Field id="fin-status" label={t.status}>
          <select id="fin-status" data-testid="finance-status" className={inputClass} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">{d.common.all}</option>
            {PAYMENT_STATUSES.map((st) => <option key={st} value={st}>{label(d.codes.paymentStatus, st)}</option>)}
          </select>
        </Field>
        <Field id="fin-from" label={t.from}>
          <input id="fin-from" type="date" className={inputClass} value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
        </Field>
        <Field id="fin-to" label={t.to}>
          <input id="fin-to" type="date" className={inputClass} value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
        </Field>
      </div>

      {list.loading && !list.data && <Loading />}
      {list.error && !list.data && <ErrorBox error={list.error} onRetry={list.reload} />}
      {list.data?.items.length === 0 && <EmptyState message={t.empty} />}
      {list.data && list.data.items.length > 0 && (
        <ul className="space-y-3" aria-label={t.transactions} data-testid="transactions-list">
          {list.data.items.map((x) => {
            const { paymentId } = x;
            const facts: [string, string | null][] = [
              [t.fields.charged, money(x.chargedMinor, x.currency)],
              [t.fields.fee, money(x.feeMinor, x.currency)],
              [t.fields.net, money(x.netMinor, x.currency)],
              [t.fields.refunded, x.refundedMinor === null ? null : `${money(x.refundedMinor, x.currency)} — ${x.refundReason}`],
              [t.fields.network, [x.network, x.country].filter(Boolean).join(' · ') || null],
              [t.fields.transaction, x.transactionRef],
              [t.fields.receipt, x.receiptNumber],
            ];
            return (
              <li key={paymentId ?? x.orderId} className="rounded-2xl border border-line bg-white p-4 shadow-card" data-testid="transaction">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-navy">{money(x.amountMinor, x.currency)} · {label(d.codes.offer, x.offerCode)} · {format(t.installment, { n: x.installment })}</p>
                    <p className="text-sm text-ink-soft">{x.memberName ?? t.unknownMember} · {formatDate(x.createdAt, locale, true)}</p>
                  </div>
                  <Badge tone={paymentTone(x.status)}>{label(d.codes.paymentStatus, x.status)}</Badge>
                </div>
                {paymentId && (
                  <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                    {facts.filter(([, v]) => v).map(([k, v]) => (
                      <div key={k} className="flex flex-wrap gap-x-2">
                        <dt className="font-semibold text-navy">{k}</dt>
                        <dd className="break-all">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {isOwner && paymentId && x.status === 'PAID' && refunding !== paymentId && (
                  <Button variant="secondary" className="mt-3" onClick={() => setRefunding(paymentId)}>{t.refund.open}</Button>
                )}
                {paymentId && refunding === paymentId && <RefundForm tx={{ ...x, paymentId }} onDone={refresh} onCancel={() => setRefunding(null)} />}
              </li>
            );
          })}
        </ul>
      )}
      {list.data && (
        <Pagination
          page={list.data.page}
          pageSize={list.data.pageSize}
          total={list.data.total}
          onChange={(p) => {
            const next = new URLSearchParams(params);
            next.set('page', String(p));
            setParams(next);
          }}
        />
      )}
    </>
  );
}
