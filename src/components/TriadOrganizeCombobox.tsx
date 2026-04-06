import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

export type TriadOrganizeMode = 'quality' | 'degree';

function normalizeQuery(s: string) {
  return s.trim().toLowerCase();
}

type Opt = {
  value: TriadOrganizeMode;
  label: string;
  searchText: string;
};

const OPTIONS: Opt[] = [
  {
    value: 'quality',
    label: 'Chord quality',
    searchText: 'chord quality quality triad major minor section',
  },
  {
    value: 'degree',
    label: 'Scale degree',
    searchText: 'scale degree chord in key roman analysis',
  },
];

function optionMatches(option: Opt, queryRaw: string) {
  const q = normalizeQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => option.searchText.includes(w));
}

type Props = {
  value: TriadOrganizeMode;
  onPick: (mode: TriadOrganizeMode) => void;
  containerClassName?: string;
  inputAriaLabel?: string;
};

/** Triads: searchable strip combobox for grid layout (matches `BassOnADegreeCombobox` styling). */
export default function TriadOrganizeCombobox({
  value,
  onPick,
  containerClassName = 'relative shrink-0',
  inputAriaLabel = 'Page layout — group triads by chord quality or scale degree',
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => OPTIONS.find((o) => o.value === value), [value]);
  const displayLabel = selected?.label ?? 'Chord quality';

  const filtered = useMemo(
    () => OPTIONS.filter((o) => optionMatches(o, query)),
    [query],
  );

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
    (opt: Opt) => {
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

  const listId = 'triads-organize-listbox';

  return (
    <div ref={containerRef} className={containerClassName}>
      <div className="flex min-h-11 max-w-[9.25rem] shrink-0 overflow-hidden rounded-r-xl bg-white dark:bg-gray-900">
        <div
          className="flex w-[2.125rem] shrink-0 flex-col items-center justify-center border-r border-stone-200 bg-stone-100/85 px-0.5 py-0.5 dark:border-stone-600 dark:bg-gray-800/75"
          aria-hidden
        >
          <span className="text-[7px] font-bold uppercase leading-tight tracking-wide text-stone-500 dark:text-stone-400">
            Page
          </span>
          <span className="text-[7px] font-bold uppercase leading-tight tracking-wide text-stone-500 dark:text-stone-400">
            layout
          </span>
        </div>
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            id="triads-organize-input"
            type="text"
            role="combobox"
            aria-label={inputAriaLabel}
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder=""
            title="How triad sections are arranged on this page"
            value={open ? query : displayLabel}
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
              `h-11 min-h-11 w-full min-w-0 border-0 bg-transparent py-0 pl-2 pr-7 text-left text-xs font-medium text-stone-900 shadow-none ring-0 ` +
              `rounded-none placeholder:text-stone-400 ` +
              `focus:border-0 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-stone-900/12 ` +
              `dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:ring-stone-100/18`
            }
          />
          <span
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-stone-400 dark:text-stone-500"
            aria-hidden
          >
            ⌕
          </span>
        </div>
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-0.5 max-h-48 min-w-full w-max overflow-auto rounded-md border border-stone-200 bg-white py-0.5 shadow-md shadow-stone-900/10 dark:border-stone-600 dark:bg-gray-900"
        >
          {filtered.length === 0 && (
            <li className="list-none px-2 py-1.5 text-[11px] text-stone-500 dark:text-stone-400">
              No match for “{query.trim()}”.
            </li>
          )}
          {filtered.map((opt, i) => (
            <li key={opt.value} className="list-none">
              <button
                type="button"
                role="option"
                aria-selected={value === opt.value}
                className={`
                  flex w-full text-left text-[11px] font-semibold leading-tight transition-colors
                  px-2 py-1.5
                  ${i === highlight
                    ? 'bg-stone-100 text-stone-900 dark:bg-gray-800 dark:text-stone-100'
                    : 'text-stone-800 hover:bg-stone-50 dark:text-stone-200 dark:hover:bg-gray-800/80'}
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
