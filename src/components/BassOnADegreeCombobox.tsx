import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { DEGREE_COLORS } from '../utils/musicDegrees';

function normalizeQuery(s: string) {
  return s.trim().toLowerCase();
}

type BassOnAOption = {
  value: number | null;
  label: string;
  searchText: string;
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
      searchText: `${i + 1} ${deg} step degree bass`.toLowerCase(),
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

function dotPaletteClasses(degreeHint?: string | null) {
  if (degreeHint == null) {
    return 'border-2 border-dashed border-stone-400 bg-stone-50 text-stone-500 dark:border-stone-500 dark:bg-stone-900/80 dark:text-stone-400';
  }
  const pal = DEGREE_COLORS[degreeHint] ?? 'bg-stone-500 text-white';
  return `${pal} ring-2 ring-white shadow-md dark:ring-gray-950`;
}

/** Fretboard-style circular degree dot (symbol inside). */
function BassDegreeDot({
  degreeHint,
  isAny,
}: {
  degreeHint?: string;
  isAny: boolean;
}) {
  if (isAny) {
    return (
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold leading-none ${dotPaletteClasses(null)}`}
        aria-hidden
      >
        ···
      </span>
    );
  }
  return (
    <span
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold leading-none tabular-nums ${dotPaletteClasses(degreeHint)}`}
      aria-hidden
    >
      {degreeHint ?? '?'}
    </span>
  );
}

type BassOnADegreeComboboxProps = {
  degrees: readonly string[];
  value: number | null;
  onPick: (degreeIndex: number | null) => void;
  containerClassName?: string;
  inputAriaLabel?: string;
  isTrailingShellSegment?: boolean;
};

/**
 * “Bass on A”: select-style trigger with fretboard-like degree dots; search field in the dropdown list.
 */
export default function BassOnADegreeCombobox({
  degrees,
  value,
  onPick,
  containerClassName = 'relative shrink-0 self-stretch',
  inputAriaLabel = 'Bass on A',
  isTrailingShellSegment = true,
}: BassOnADegreeComboboxProps) {
  const options = useMemo(() => buildOptions(degrees), [degrees]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const filtered = useMemo(() => options.filter((o) => optionMatches(o, query)), [options, query]);

  useEffect(() => {
    if (!open) return;
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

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
    },
    [onPick],
  );

  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
      e.preventDefault();
      return;
    }
    const maxH = Math.max(0, filtered.length - 1);
    if (e.key === 'ArrowDown') {
      setHighlight((h) => Math.min(h + 1, maxH));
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
  const isAny = value === null;

  return (
    <div ref={containerRef} className={containerClassName}>
      <div
        className={`flex min-h-11 min-w-[5.75rem] shrink-0 self-stretch overflow-hidden bg-white dark:bg-gray-900 ${isTrailingShellSegment ? 'rounded-r-xl' : ''}`}
      >
        <button
          type="button"
          className={
            `flex min-h-11 w-full min-w-0 flex-row items-stretch text-left ` +
            `focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-stone-900/12 ` +
            `dark:focus-visible:ring-stone-100/18`
          }
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listId : undefined}
          aria-label={
            isAny
              ? 'Bass on A: any step'
              : selectedOption
                ? `Bass on A: ${selectedOption.degreeHint ?? '?'}, step ${selectedOption.label}`
                : inputAriaLabel
          }
          onClick={() => {
            setOpen((o) => {
              if (o) setQuery('');
              return !o;
            });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setOpen((o) => {
                if (o) setQuery('');
                else setQuery('');
                return !o;
              });
            }
          }}
        >
          <span
            className="flex w-[2.125rem] shrink-0 flex-col items-center justify-center border-r border-stone-200 bg-stone-100/85 px-0.5 py-0.5 dark:border-stone-600 dark:bg-gray-800/75"
            aria-hidden
          >
            <span className="text-[7px] font-bold uppercase leading-tight tracking-wide text-stone-500 dark:text-stone-400">
              Bass
            </span>
            <span className="text-[7px] font-bold uppercase leading-tight tracking-wide text-stone-500 dark:text-stone-400">
              on A
            </span>
          </span>
          <span className="flex min-w-0 flex-1 items-center justify-center px-3 py-0">
            <BassDegreeDot degreeHint={isAny ? undefined : selectedOption?.degreeHint} isAny={isAny} />
          </span>
        </button>
      </div>

      {open && (
        <div
          className="absolute z-40 mt-0.5 min-w-full max-w-[min(100%,18rem)] overflow-hidden rounded-lg border border-stone-200 bg-white shadow-md shadow-stone-900/10 dark:border-stone-600 dark:bg-gray-900"
          role="presentation"
        >
          <div className="border-b border-stone-200 bg-stone-50 p-1.5 dark:border-stone-600 dark:bg-gray-800/90">
            <label className="sr-only" htmlFor="triads-bass-a-search">
              {inputAriaLabel}
            </label>
            <input
              ref={searchInputRef}
              id="triads-bass-a-search"
              type="search"
              role="combobox"
              aria-label={inputAriaLabel}
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder="Search…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
              className="w-full rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 shadow-inner focus:border-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-900/10 dark:border-stone-600 dark:bg-gray-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-500 dark:focus:ring-stone-100/15"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-48 overflow-auto py-0.5" aria-label={inputAriaLabel}>
            {filtered.length === 0 && (
              <li className="list-none px-2 py-1.5 text-center text-[10px] text-stone-500 dark:text-stone-400">
                No matches
              </li>
            )}
            {filtered.map((opt, i) => (
              <li key={opt.value === null ? 'any' : opt.value} className="list-none">
                <button
                  type="button"
                  role="option"
                  aria-selected={opt.value === null ? value === null : value === opt.value}
                  aria-label={
                    opt.degreeHint != null
                      ? `Step ${opt.label}, ${opt.degreeHint}`
                      : 'Any step'
                  }
                  className={`
                    flex w-full items-center justify-center px-2 py-2 transition-colors
                    ${i === highlight ? 'bg-stone-100 dark:bg-gray-800' : 'hover:bg-stone-50 dark:hover:bg-gray-800/80'}
                  `}
                  onMouseEnter={() => setHighlight(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitPick(opt)}
                >
                  <BassDegreeDot degreeHint={opt.degreeHint} isAny={opt.value === null} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
