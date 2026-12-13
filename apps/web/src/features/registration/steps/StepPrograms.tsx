import { Briefcase, Check, Laptop, Sprout, type LucideIcon } from 'lucide-react';
import { PROGRAMS, type Program } from '@yodina/shared';
import { useDict } from '../../../i18n';
import { FieldError, Hint, describedBy } from '../../../components/forms/fields';
import type { StepProps } from './types';

const ICONS: Record<Program, LucideIcon> = {
  personal_development: Sprout,
  business_entrepreneurship: Briefcase,
  digital_technology: Laptop,
};

/** Étape 5 : trois cartes cochables, aucune présélection. */
export function StepPrograms({ values, set, err }: StepProps) {
  const d = useDict().form;
  const error = err('programs', 'choice');
  const toggle = (p: Program) =>
    set('programs', values.programs.includes(p) ? values.programs.filter((x) => x !== p) : [...values.programs, p]);
  return (
    <fieldset
      data-field="programs"
      data-testid="group-programs"
      aria-describedby={describedBy('g-programs-hint', !!error && 'g-programs-error')}
      className="min-w-0"
    >
      <legend className="text-base font-bold uppercase leading-snug text-navy">{d.fields.programs.legend}</legend>
      <Hint id="g-programs-hint">{d.fields.programs.hint}</Hint>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {PROGRAMS.map((p) => {
          const Icon = ICONS[p];
          const checked = values.programs.includes(p);
          return (
            <label
              key={p}
              className={`group relative flex cursor-pointer flex-col rounded-2xl border-2 p-5 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky ${
                checked ? 'border-emerald-700 bg-emerald-100' : error ? 'border-crimson/60 bg-white' : 'border-line bg-white hover:border-navy-700'
              }`}
            >
              <input
                type="checkbox"
                name="programs[]"
                value={p}
                checked={checked}
                data-testid={`program-${p}`}
                onChange={() => toggle(p)}
                className="peer sr-only"
              />
              <span
                className={`flex size-12 items-center justify-center rounded-xl ${
                  checked ? 'bg-emerald-700 text-white' : 'bg-navy text-gold'
                }`}
                aria-hidden="true"
              >
                <Icon className="size-6" />
              </span>
              <span className="mt-3 inline-flex w-fit rounded-full bg-gold px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-navy-900">
                {d.programs.free}
              </span>
              <span className="mt-2 font-display text-lg font-semibold leading-snug text-navy">{d.programs[p].title}</span>
              <span className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{d.programs[p].description}</span>
              <span
                className={`mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 px-4 text-sm font-semibold ${
                  checked ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-navy text-navy'
                }`}
              >
                {checked ? <Check aria-hidden="true" className="size-4" /> : null}
                {checked ? d.programs.chosen : d.programs.choose}
              </span>
            </label>
          );
        })}
      </div>
      <FieldError id="g-programs-error">{error}</FieldError>
    </fieldset>
  );
}
