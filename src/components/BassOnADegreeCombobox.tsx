import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

function normalizeQuery(s: string) {
  return s.trim().toLowerCase();
}

type BassOnAOption = {
  value: number | null;
  label: string;
  searchText: string;
  /** Scale degree symbol for tooltips / search (not shown in the list label). */
  degreeHint?: string;
};

function buildOptions(degrees: readonly string[]): BassOnAOption[] {
  return [
    {
      value: null,
      label: 'any',
      searchText: 'any all none',
    },
    ...degrees.map((deg, i) => ({
      value: i,
      label: String(i + 1),
      searchText: `${i + 1} ${deg} step degree`.toLowerCase(),
      degreeHint: deg,
    })),
  ];
}

function optionMatches(option: BassOnAOption, queryRaw: string) {
  const q = normalizeQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => option.searchText.includes(w));
}

type BassOnADegreeComboboxProps = {
  degrees: readonly string[];
  value: number | null;
  onPick: (degreeIndex: number | null) => void;
  containerClassName?: string;
  inputAriaLabel?: string;
  /** When false, outer corners stay square (another segment follows in the same shell). */
  isTrailingShellSegment?: boolean;
};

/**
 * Searchable dropdown for “bass on A”: any, or scale step 1…n with degree symbols.
 */
export default function BassOnADegreeCombobox({
  degrees,
  value,
  onPick,
  containerClassName = 'relative h-full min-h-0 min-w-0 flex-1',
  inputAriaLabel = 'Bass on A — search or choose any or a scale step',
  isTrailingShellSegment = true,
}: BassOnADegreeComboboxProps) {
  const options = useMemo(() => buildOptions(degrees), [degrees]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const displayLabel = selectedOption?.label ?? 'any';

  const filtered = useMemo(
    () => options.filter((o) => optionMatches(o, query)),
    [options, query],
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
    (opt: BassOnAOption) => {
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

  const listId = 'triads-bass-a-degree-listbox';

  return (
    <div ref={containerRef} className={containerClassName}>
      <div className="relative h-full min-w-0 overflow-hidden bg-white dark:bg-gray-900">
        <input
          ref={inputRef}
          id="triads-bass-a-degree-input"
          type="text"
          role="combobox"
          aria-label={inputAriaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Bass on A"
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
            `w-full min-w-0 border-0 bg-transparent py-3 pl-3 pr-10 text-sm text-stone-900 placeholder:text-stone-500 shadow-none ring-0
            rounded-none ${isTrailingShellSegment ? 'rounded-r-xl' : ''}
            focus:border-0 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-stone-900/12
            dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:ring-stone-100/18`
          }
        />
        <span
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-400 dark:text-stone-500"
          aria-hidden
        >
          ⌕
        </span>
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
            <li key={opt.value === null ? 'any' : opt.value} className="list-none">
              <button
                type="button"
                role="option"
                aria-selected={
                  opt.value === null ? value === null : value === opt.value
                }
                title={
                  opt.degreeHint != null
                    ? `${opt.degreeHint} on A (step ${opt.label})`
                    : undefined
                }
                aria-label={
                  opt.degreeHint != null
                    ? `Step ${opt.label}, degree ${opt.degreeHint} on A`
                    : 'any'
                }
                className={`
                  flex w-full text-left font-mono text-[11px] font-semibold leading-tight transition-colors
                  px-2 py-1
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
