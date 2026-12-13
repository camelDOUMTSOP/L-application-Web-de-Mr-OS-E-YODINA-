import type { Distribution } from '@yodina/shared';
import { format, useDict } from '../i18n';
import { Card } from './ui';

interface Props {
  title: string;
  data: Distribution[];
  labelOf: (key: string) => string;
  testId: string;
  /** Nombre maximum de lignes affichées (le reste est regroupé en note). */
  limit?: number;
  accent?: boolean;
}

/** Barres horizontales accessibles : la valeur et le pourcentage sont en texte. */
export function DistributionBars({ title, data, labelOf, testId, limit = 8, accent = false }: Props) {
  const d = useDict();
  const total = data.reduce((s, x) => s + x.count, 0);
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const shown = sorted.slice(0, limit);
  const rest = sorted.length - shown.length;
  const max = shown[0]?.count ?? 0;
  const nf = new Intl.NumberFormat(document.documentElement.lang);
  return (
    <Card data-testid={testId} aria-labelledby={`${testId}-t`}>
      <h3 id={`${testId}-t`} className="text-lg font-semibold">
        {title}
      </h3>
      {shown.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{d.dashboard.noData}</p>
      ) : (
        <ul className="mt-4 space-y-3" aria-label={format(d.dashboard.barsLabel, { title })}>
          {shown.map((row, i) => {
            const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
            const width = max > 0 ? Math.max(2, Math.round((row.count / max) * 100)) : 0;
            return (
              <li key={row.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-ink">{labelOf(row.key)}</span>
                  <span className="shrink-0 tabular-nums text-ink-soft">
                    <strong className="text-navy">{nf.format(row.count)}</strong> · {pct} %
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-navy-50" aria-hidden="true">
                  <div
                    className={`h-full rounded-full ${accent ? 'bg-gold-600' : i === 0 ? 'bg-navy' : 'bg-sky-700'}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {rest > 0 && <p className="mt-3 text-sm text-ink-soft">{format(d.common.moreCount, { count: rest })}</p>}
    </Card>
  );
}
