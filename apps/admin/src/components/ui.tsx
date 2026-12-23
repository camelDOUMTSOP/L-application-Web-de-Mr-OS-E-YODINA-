import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { useDict, format } from '../i18n';
import type { InstallmentState } from '@yodina/shared';
import type { ApiError } from '../lib/api';

export const inputClass =
  'min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base text-ink placeholder:text-ink-soft disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-soft';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
const variants: Record<Variant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-700 disabled:bg-slate-300 disabled:text-slate-600',
  secondary:
    'border border-navy bg-white text-navy hover:bg-navy-50 disabled:border-slate-300 disabled:text-slate-500',
  danger: 'bg-crimson text-white hover:bg-crimson/90 disabled:bg-slate-300 disabled:text-slate-600',
  ghost: 'text-navy hover:bg-navy-50 disabled:text-slate-500',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export const linkButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-navy bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-navy-50';

export type Tone = 'neutral' | 'info' | 'warn' | 'good' | 'bad';
const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-300',
  info: 'bg-sky-100 text-sky-700 ring-sky-700/30',
  warn: 'bg-gold-100 text-amber-900 ring-gold-600/40',
  good: 'bg-emerald-100 text-emerald-700 ring-emerald-700/30',
  bad: 'bg-crimson-100 text-crimson ring-crimson/30',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export const memberStatusTone = (s: string): Tone =>
  s === 'approved' ? 'good' : s === 'rejected' ? 'bad' : s === 'pending' ? 'warn' : 'neutral';
export const representationTone = (s: string): Tone =>
  s === 'approved' ? 'good' : s === 'declined' ? 'bad' : s === 'under_review' ? 'warn' : s === 'interested' ? 'info' : 'neutral';
export const contactTone = (s: string): Tone =>
  s === 'new' ? 'info' : s === 'replied' ? 'good' : 'neutral';
export const testimonialTone = (s: string): Tone =>
  s === 'published' ? 'good' : s === 'rejected' ? 'bad' : s === 'pending' ? 'warn' : 'neutral';

export const installmentTone = (s: InstallmentState): Tone =>
  s === 'complete' ? 'good' : s === 'overdue' ? 'bad' : s === 'grace' ? 'warn' : 'neutral';
export const paymentTone = (s: string): Tone =>
  s === 'PAID' ? 'good' : s === 'FAILED' ? 'bad' : s === 'PENDING' ? 'warn' : s === 'REFUNDED' ? 'info' : 'neutral';

export function PageHeader({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {intro && <p className="mt-1 text-ink-soft">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className = '',
  ...rest
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 shadow-card ${className}`} {...rest}>
      {children}
    </section>
  );
}

export function Loading({ label }: { label?: string }) {
  const d = useDict();
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-16 text-ink-soft" data-testid="loading">
      <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{label ?? d.common.loading}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: ApiError | null; onRetry?: () => void }) {
  const d = useDict();
  const msg = error?.status === 0 ? d.common.errorNetwork : d.common.errorGeneric;
  return (
    <div role="alert" className="rounded-2xl border border-crimson/30 bg-crimson-100 p-5 text-crimson" data-testid="error-box">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="size-5" aria-hidden="true" />
        {d.common.errorTitle}
      </p>
      <p className="mt-1 text-sm text-ink">{msg}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-3" onClick={onRetry}>
          {d.common.retry}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center text-ink-soft" data-testid="empty-state">
      <Inbox className="size-8 text-navy-700" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (p: number) => void;
}) {
  const d = useDict();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pagination" data-testid="pagination">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {d.common.previous}
      </Button>
      <p className="text-sm text-ink-soft" aria-live="polite">
        {format(d.common.page, { page, pages })}
      </p>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        {d.common.next}
      </Button>
    </nav>
  );
}

export function Field({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-navy">
        {label}
      </label>
      {children}
      {help && (
        <p id={`${id}-help`} className="mt-1 text-sm text-ink-soft">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-sm font-medium text-crimson">
          {error}
        </p>
      )}
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'success' | 'error' | 'warn' | 'info'; children: ReactNode }) {
  const cls = {
    success: 'border-emerald-700/30 bg-emerald-100 text-emerald-700',
    error: 'border-crimson/30 bg-crimson-100 text-crimson',
    warn: 'border-gold-600/40 bg-gold-100 text-amber-900',
    info: 'border-sky-700/30 bg-sky-100 text-sky-700',
  }[tone];
  return <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${cls}`}>{children}</div>;
}

/** Zone aria-live persistante pour les retours d'action. */
export function LiveRegion({ children }: { children?: ReactNode }) {
  return (
    <div role="status" aria-live="polite" data-testid="live-region">
      {children}
    </div>
  );
}
