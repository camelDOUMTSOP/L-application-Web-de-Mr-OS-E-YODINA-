import type { ChangeEvent, HTMLInputTypeAttribute, InputHTMLAttributes, ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

export const inputBase =
  'min-h-12 w-full rounded-xl border bg-white px-4 py-2.5 text-base text-ink placeholder:text-slate-500';
export const inputBorder = (invalid?: boolean) =>
  invalid ? 'border-crimson ring-1 ring-crimson' : 'border-slate-500';

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-crimson" data-testid="field-error">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function Hint({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1 text-sm text-ink-soft">
      {children}
    </p>
  );
}

export const describedBy = (...ids: Array<string | false | undefined>) =>
  ids.filter(Boolean).join(' ') || undefined;

interface FieldProps {
  /** Id de base : l'élément porte `id`, l'aide `id-hint`, l'erreur `id-error`. */
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optionalText?: string;
  children: (a: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode;
}

/** Étiquette + aide + erreur autour d'un contrôle unique. */
export function Field({ id, label, hint, error, optionalText, children }: FieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="block text-base font-semibold text-navy">
        {label}
        {optionalText ? <span className="ml-2 text-sm font-normal text-ink-soft">({optionalText})</span> : null}
      </label>
      <Hint id={hintId}>{hint}</Hint>
      <div className="mt-2">
        {children({
          id,
          'aria-describedby': describedBy(!!hint && hintId, !!error && errorId),
          'aria-invalid': error ? true : undefined,
        })}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

interface TextFieldProps {
  id: string;
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optionalText?: string;
  value: string;
  onChange: (value: string) => void;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
  maxLength?: number;
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode'];
  testId?: string;
}

export function TextField({
  id,
  name,
  label,
  hint,
  error,
  optionalText,
  value,
  onChange,
  type = 'text',
  placeholder,
  maxLength,
  autoComplete,
  inputMode,
  testId,
}: TextFieldProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} optionalText={optionalText}>
      {(a) => (
        <input
          {...a}
          name={name}
          data-field={name}
          data-testid={testId ?? `field-${name}`}
          type={type}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={autoComplete}
          inputMode={inputMode}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          className={`${inputBase} ${inputBorder(!!error)}`}
        />
      )}
    </Field>
  );
}

interface TextAreaFieldProps extends Omit<TextFieldProps, 'type' | 'inputMode' | 'autoComplete'> {
  rows?: number;
}

export function TextAreaField({
  id,
  name,
  label,
  hint,
  error,
  optionalText,
  value,
  onChange,
  placeholder,
  maxLength,
  rows = 4,
  testId,
}: TextAreaFieldProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} optionalText={optionalText}>
      {(a) => (
        <textarea
          {...a}
          name={name}
          data-field={name}
          data-testid={testId ?? `field-${name}`}
          value={value}
          rows={rows}
          placeholder={placeholder}
          maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputBase} resize-y ${inputBorder(!!error)}`}
        />
      )}
    </Field>
  );
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

interface ChoiceGroupProps<T extends string> {
  name: string;
  legend: ReactNode;
  hint?: ReactNode;
  error?: string;
  /** Numéro de la question, affiché devant la légende. */
  number?: number;
  options: readonly ChoiceOption<T>[];
  /** Choix multiple (cases à cocher) ou unique (boutons radio). */
  multiple?: boolean;
  value: T | '' | readonly T[];
  onChange: (value: T | '' | T[]) => void;
  testId?: string;
  /** Contenu affiché sous la liste (ex. champ « Autre »). */
  children?: ReactNode;
}

/** Groupe de choix (radio ou cases) en cartes tactiles de 48 px minimum. */
export function ChoiceGroup<T extends string>({
  name,
  legend,
  hint,
  error,
  number,
  options,
  multiple,
  value,
  onChange,
  testId,
  children,
}: ChoiceGroupProps<T>) {
  const hintId = `g-${name}-hint`;
  const errorId = `g-${name}-error`;
  const selected: readonly T[] = Array.isArray(value) ? (value as readonly T[]) : value ? [value as T] : [];
  return (
    <fieldset
      data-field={name}
      data-testid={testId ?? `group-${name}`}
      aria-describedby={describedBy(!!hint && hintId, !!error && errorId)}
      className="min-w-0"
    >
      <legend className="text-base font-semibold text-navy">
        {number ? <span className="mr-1.5 text-sky-700">{number}.</span> : null}
        {legend}
      </legend>
      <Hint id={hintId}>{hint}</Hint>
      <div className="mt-3 grid gap-2">
        {options.map((o) => {
          const checked = selected.includes(o.value);
          return (
            <label
              key={o.value}
              className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border-2 px-3.5 py-3 text-base leading-snug transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky ${
                checked ? 'border-navy bg-navy-50 text-navy' : 'border-line bg-white text-ink hover:border-navy-700'
              } ${error ? 'border-crimson/60' : ''}`}
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={multiple ? `${name}[]` : name}
                value={o.value}
                checked={checked}
                data-testid={`${name}-${o.value}`}
                onChange={() => {
                  if (multiple) {
                    onChange(checked ? selected.filter((v) => v !== o.value) : [...selected, o.value]);
                  } else {
                    onChange(o.value);
                  }
                }}
                className="mt-0.5 size-5 shrink-0 accent-navy"
              />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
      {children}
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}

interface CheckboxFieldProps {
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  hint?: ReactNode;
  error?: string;
  testId?: string;
}

/** Case à cocher unique (consentements). */
export function CheckboxField({ name, checked, onChange, children, hint, error, testId }: CheckboxFieldProps) {
  const id = `c-${name}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div>
      <label
        htmlFor={id}
        className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border-2 bg-white px-3.5 py-3 text-base leading-snug has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky ${
          error ? 'border-crimson' : checked ? 'border-navy' : 'border-line'
        }`}
      >
        <input
          id={id}
          type="checkbox"
          name={name}
          data-field={name}
          data-testid={testId ?? `consent-${name}`}
          checked={checked}
          aria-describedby={describedBy(!!hint && hintId, !!error && errorId)}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-navy"
        />
        <span>{children}</span>
      </label>
      <Hint id={hintId}>{hint}</Hint>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

