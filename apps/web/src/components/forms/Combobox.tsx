import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface ComboOption {
  value: string;
  /** Texte affiché dans le champ une fois l'option choisie. */
  label: string;
  /** Texte (déjà normalisé) sur lequel porte la recherche. */
  search: string;
}

/** Minuscules sans accents, pour une recherche tolérante. */
export const normalizeSearch = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

interface ComboboxProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly ComboOption[];
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  ariaLabel?: string;
  noResultsText: string;
  /** Nom de la liste pour les lecteurs d'écran. */
  listLabel: string;
  toggleLabel: string;
  renderOption?: (option: ComboOption) => ReactNode;
  /** Texte du champ fermé (par défaut : le libellé de l'option). */
  displayValue?: (option: ComboOption | undefined) => string;
  matches?: (option: ComboOption, query: string) => boolean;
  className?: string;
  listClassName?: string;
  inputClassName?: string;
  dataField?: string;
  testId?: string;
  autoComplete?: string;
  /** Contenu à gauche dans le champ fermé (ex. drapeau). */
  leading?: (option: ComboOption | undefined) => ReactNode;
}

/** Liste déroulante avec recherche (modèle ARIA « combobox » avec liste, navigation au clavier). */
export function Combobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  invalid,
  describedBy,
  ariaLabel,
  noResultsText,
  listLabel,
  toggleLabel,
  renderOption,
  displayValue,
  matches,
  className = '',
  listClassName = '',
  inputClassName = '',
  dataField,
  testId,
  autoComplete = 'off',
  leading,
}: ComboboxProps) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value);
  const closedText = displayValue ? displayValue(selected) : (selected?.label ?? '');

  const filtered = useMemo(() => {
    const q = normalizeSearch(query ?? '');
    if (!q) return options;
    return options.filter((o) => (matches ? matches(o, q) : o.search.includes(q)));
  }, [options, query, matches]);

  const activeIndex = Math.min(active, Math.max(filtered.length - 1, 0));
  const optionId = (i: number) => `${uid}-opt-${i}`;

  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const close = () => {
    setOpen(false);
    setQuery(null);
  };

  const openList = () => {
    if (open) return;
    const idx = filtered.findIndex((o) => o.value === value);
    setActive(idx >= 0 ? idx : 0);
    setOpen(true);
  };

  const choose = (opt: ComboOption) => {
    onChange(opt.value);
    close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!open) openList();
        else setActive((activeIndex + 1) % Math.max(filtered.length, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!open) openList();
        else setActive((activeIndex - 1 + filtered.length) % Math.max(filtered.length, 1));
        break;
      case 'Home':
        if (open) {
          e.preventDefault();
          setActive(0);
        }
        break;
      case 'End':
        if (open) {
          e.preventDefault();
          setActive(Math.max(filtered.length - 1, 0));
        }
        break;
      case 'Enter':
        if (open) {
          e.preventDefault();
          const opt = filtered[activeIndex];
          if (opt) choose(opt);
        }
        break;
      case 'Escape':
        if (open) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
        break;
      case 'Tab':
        close();
        break;
      default:
    }
  };

  return (
    <div className={`relative ${className}`}>
      {leading && !(open && query !== null) ? (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xl">
          {leading(selected)}
        </span>
      ) : null}
      <input
        ref={inputRef}
        id={id}
        data-field={dataField}
        data-testid={testId}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && filtered.length > 0 ? optionId(activeIndex) : undefined}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        autoComplete={autoComplete}
        autoCapitalize="off"
        spellCheck={false}
        placeholder={placeholder}
        value={open && query !== null ? query : closedText}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={(e) => e.currentTarget.select()}
        onClick={openList}
        onBlur={close}
        onKeyDown={onKeyDown}
        className={`min-h-12 w-full rounded-xl border bg-white pr-10 text-base text-ink placeholder:text-slate-500 ${
          leading ? 'pl-11' : 'pl-4'
        } ${invalid ? 'border-crimson ring-1 ring-crimson' : 'border-slate-500'} ${inputClassName}`}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={toggleLabel}
        aria-hidden="true"
        onMouseDown={(e) => {
          e.preventDefault();
          if (open) close();
          else {
            inputRef.current?.focus();
            openList();
          }
        }}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-navy"
      >
        <ChevronDown aria-hidden="true" className={`size-5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={listLabel}
        hidden={!open}
        onMouseDown={(e) => e.preventDefault()}
        className={`absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-slate-400 bg-white py-1 shadow-card ${listClassName}`}
      >
        {open && filtered.length === 0 ? (
          <li role="presentation" className="px-4 py-3 text-sm text-ink-soft">
            {noResultsText}
          </li>
        ) : null}
        {open
          ? filtered.map((o, i) => (
              <li
                key={o.value}
                id={optionId(i)}
                role="option"
                aria-selected={o.value === value}
                onClick={() => choose(o)}
                className={`flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2 text-base ${
                  i === activeIndex ? 'bg-navy-50 text-navy' : 'text-ink'
                } ${o.value === value ? 'font-semibold' : ''}`}
              >
                {renderOption ? renderOption(o) : o.label}
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}
