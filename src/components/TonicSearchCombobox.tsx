import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ROOT_NOTE_OPTIONS } from '../utils/noteLabel';

function normalizeQuery(s: string) {
  return s.trim().toLowerCase();
}

type TonicOption = { value: number; label: string; searchText: string };

function optionMatches(option: TonicOption, queryRaw: string) {
  const q = normalizeQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => option.searchText.includes(w));
}

const NOTE_OPTIONS: TonicOption[] = ROOT_NOTE_OPTIONS.map(({ value, label }) => ({
  value,
  label,
  searchText: label.toLowerCase(),
}));

type TonicSearchComboboxProps = {
  value: number;
  onPick: (pc: number) => void;
  containerClassName?: string;
  inputAriaLabel?: string;
  compact?: boolean;
};

/** Searchable tonic picker — same input/list pattern as `ScaleSearchCombobox`. */
export default function TonicSearchCombobox({
  value,
  onPick,
  containerClassName = 'relative w-full max-w-[7rem]',
  inputAriaLabel = 'Search or choose tonic (root)',
  compact = true,
}: TonicSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => NOTE_OPTIONS.find((o) => o.value === value),
    [value],
  );

  const displayLabel = selectedOption?.label ?? 'Tonic…';

  const filtered = useMemo(() => {
    return NOTE_OPTIONS.filter((o) => optionMatches(o, query));
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e: MouseEvent) => {
      const t = e.target;
      if (containerRef.current && t instanceof Node && !containerRef.current.contains(t)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const commitPick = useCallback(
    (opt: TonicOption) => {
      onPick(opt.value);
      setOpen(false);
      setQuery('');
      inputRef.current?.blur();
    },
    [onPick],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      setQuery('');
      e.preventDefault();
      return;
    }
    if (!open) return;

    if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown') {
      setHighlight((h) => Math.min(h + 1, Math.max(0, filtered.length - 1)));
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowUp') {
      setHighlight((h) => Math.max(h - 1, 0));
      e.preventDefault();
      return;
    }
    const picked = filtered[highlight];
    if (e.key === 'Enter' && picked) {
      commitPick(picked);
      e.preventDefault();
    }
  };

  const listId = 'tonic-search-listbox';

  const inputPad = compact ? 'py-1 pl-2 pr-7 text-[11px] leading-tight' : 'py-3 pl-4 pr-11 text-sm';
  const inputRound = compact ? 'rounded-md' : 'rounded-xl';
  const listRound = compact ? 'rounded-md' : 'rounded-xl';
  const listMaxH = compact ? 'max-h-48' : 'max-h-72';
  const rowPad = compact ? 'px-2 py-1 text-[11px] leading-tight' : 'px-4 py-2 text-sm';
  const emptyPad = compact ? 'px-2 py-1.5 text-[11px]' : 'px-4 py-3 text-sm';
  const iconRight = compact ? 'right-1.5 text-[9px]' : 'right-3.5 text-xs';
  const ringOff = compact ? 'focus:ring-1 focus:ring-offset-1' : 'focus:ring-2 focus:ring-offset-2';

  return (
    <div ref={containerRef} className={containerClassName}>
      <div className="relative">
        <input
          ref={inputRef}
          id="tonic-search-input"
          type="text"
          role="combobox"
          aria-label={inputAriaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={displayLabel}
          value={open ? query : ''}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onKeyDown={onKeyDown}
          className={
            `w-full border border-stone-200/90 bg-white text-stone-900 placeholder:text-stone-500
            shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow
            focus:border-stone-400 focus:outline-none focus:ring-stone-900/15
            dark:border-stone-600 dark:bg-gray-900 dark:text-stone-100 dark:placeholder:text-stone-500
            dark:focus:border-stone-500 dark:focus:ring-stone-100/20 dark:hover:border-stone-500 ` +
            ringOff +
            ` hover:border-stone-300 ` +
            inputRound +
            ' ' +
            inputPad
          }
        />
        <span
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 font-medium text-stone-400 dark:text-stone-500 ${iconRight}`}
          aria-hidden
        >
          ⌕
        </span>
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute z-30 mt-0.5 ${listMaxH} min-w-full w-max overflow-auto border border-stone-200 bg-white ${compact ? 'py-0.5' : 'py-1'} shadow-md shadow-stone-900/10 ${listRound}`}
        >
          {filtered.length === 0 && (
            <li className={`${emptyPad} text-stone-500 dark:text-stone-400`}>No notes match “{query.trim()}”.</li>
          )}
          {filtered.map((opt: TonicOption, i: number) => (
            <li key={opt.value} className="list-none">
              <button
                type="button"
                role="option"
                aria-selected={value === opt.value}
                className={`
                  flex w-full text-left font-mono font-semibold transition-colors ${rowPad}
                  ${i === highlight ? 'bg-stone-100 text-stone-900 dark:bg-gray-800 dark:text-stone-100' : 'text-stone-800 hover:bg-stone-50 dark:text-stone-200 dark:hover:bg-gray-800/80'}
                `}
                onMouseEnter={() => setHighlight(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitPick(opt)}
              >
                {opt.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
