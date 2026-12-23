import { ShieldAlert, ServerCrash } from 'lucide-react';
import { useDict } from '../i18n';
import { Button } from './ui';

export function DeniedScreen({ variant = 'denied', onRetry }: { variant?: 'denied' | 'unavailable' | 'owner' | 'manager'; onRetry?: () => void }) {
  const d = useDict();
  const text =
    variant === 'denied'
      ? { title: d.denied.title, body: d.denied.body }
      : variant === 'owner'
        ? { title: d.denied.insufficientTitle, body: d.denied.insufficientBody }
        : variant === 'manager'
          ? { title: d.denied.insufficientTitle, body: d.denied.managerBody }
        : { title: d.denied.unavailableTitle, body: d.denied.unavailableBody };
  const Icon = variant === 'unavailable' ? ServerCrash : ShieldAlert;
  const full = variant !== 'owner' && variant !== 'manager';
  const Wrapper = full ? 'main' : 'div';
  return (
    <Wrapper className={`grid place-items-center px-4 ${full ? 'min-h-dvh bg-mist' : 'py-16'}`}>
      <div role={variant === 'denied' ? 'alert' : 'status'} className="max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-card" data-testid={`screen-${variant}`}>
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-crimson-100 text-crimson">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold">{text.title}</h1>
        <p className="mt-2 text-ink-soft">{text.body}</p>
        {variant === 'denied' && <p className="mt-4 text-sm text-ink-soft">{d.denied.hint}</p>}
        {variant === 'unavailable' && onRetry && (
          <Button className="mt-5" onClick={onRetry}>
            {d.common.retry}
          </Button>
        )}
      </div>
    </Wrapper>
  );
}
