import { Check } from 'lucide-react';

/** Liste à puces « coche » (listes d'actions, contenus d'accompagnement). */
export function CheckList({
  items,
  columns = false,
  className = '',
}: {
  items: readonly string[];
  columns?: boolean;
  className?: string;
}) {
  return (
    <ul className={`grid gap-x-8 gap-y-2.5 ${columns ? 'sm:grid-cols-2' : ''} ${className}`}>
      {items.map((it) => (
        <li key={it} className="flex items-start gap-3 leading-snug">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
          </span>
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}
