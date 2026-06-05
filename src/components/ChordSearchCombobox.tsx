import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import type { FlatChordOption } from '../data/chordCatalog';
import { parseChordSearchCommand } from '../utils/chordSearchCommand';
import { filterChordOptions } from '../utils/chordSearchFilter';
import { ScaleDegreeChips } from './ScaleDegreeChips';

type ChordSearchComboboxProps = {
  /** Encoded quality key, e.g. "min7", or null when the interval set is custom. */
  value: string | null;
  /** Root note name to display alongside the quality suffix, e.g. "A". */
  rootName: string;
  /** Full chord catalog to search and display. */
  options: FlatChordOption[];
  /** Called when user picks an option. `rootPc` is set only when the query contained a root note. */
  onPick: (value: string, rootPc?: number) => void;
  containerClassName?: string;
};

export type ChordSearchComboboxHandle = {
  focusPicker: () => void;
};

const ChordSearchCombobox = forwardRef<ChordSearchComboboxHandle, ChordSearchComboboxProps>(
  function ChordSearchCombobox({ value, rootName, options, onPick, containerClassName = 'relative w-full min-w-0 max-w-full' }, ref) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlight, setHighlight] = useState(0);
    const containerRef   = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({
      focusPicker: () => {
        setQuery('');
        setOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
      },
    }), []);

    const selectedOption = useMemo(() => options.find(o => o.value === value), [options, value]);

    const displayLabel = useMemo(() => {
      if (!selectedOption) return 'Custom';
      return rootName + selectedOption.suffix;
    }, [selectedOption, rootName]);

    const parsedQuery = useMemo(() => parseChordSearchCommand(query), [query]);

    const filtered = useMemo(
      () => filterChordOptions(options, parsedQuery.qualityQuery),
      [options, parsedQuery.qualityQuery],
    );

    useEffect(() => { if (open) setHighlight(0); }, [query, open]);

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

    const commitPick = useCallback((opt: FlatChordOption) => {
      const { rootPc } = parseChordSearchCommand(query);
      if (rootPc !== null) onPick(opt.value, rootPc);
      else onPick(opt.value);
      setOpen(false);
      setQuery('');
    }, [onPick, query]);

    const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') { setOpen(false); setQuery(''); e.preventDefault(); return; }
      const maxH = Math.max(0, filtered.length - 1);
      if (e.key === 'ArrowDown') { setHighlight(h => Math.min(h + 1, maxH)); e.preventDefault(); return; }
      if (e.key === 'ArrowUp')   { setHighlight(h => Math.max(h - 1, 0));    e.preventDefault(); return; }
      if (e.key === 'Enter' && filtered[highlight]) { commitPick(filtered[highlight]); e.preventDefault(); }
    };

    const listId = 'chord-search-listbox';

    return (
      <div ref={containerRef} className={containerClassName}>
        {/* ── Trigger ── */}
        <button
          type="button"
          className={
            'flex w-full items-center gap-2 rounded-xl border border-stone-200/90 bg-white text-left text-sm text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow py-2.5 pl-4 pr-3 ' +
            'hover:border-stone-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/15 focus-visible:ring-offset-2 ' +
            'dark:border-stone-600 dark:bg-gray-900 dark:text-stone-100 dark:hover:border-stone-500 dark:focus-visible:ring-stone-100/25 dark:focus-visible:ring-offset-gray-950'
          }
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listId : undefined}
          onClick={() => setOpen(o => { if (o) setQuery(''); return !o; })}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setOpen(o => { if (o) return false; setQuery(''); return true; });
            }
          }}
        >
          <span className="min-w-0 flex-1 truncate font-medium">{displayLabel}</span>
          {selectedOption && (
            <span className="hidden shrink-0 sm:flex">
              <ScaleDegreeChips steps={selectedOption.steps} />
            </span>
          )}
          <span className="shrink-0 text-stone-400 tabular-nums dark:text-stone-500" aria-hidden>
            {open ? '▴' : '▾'}
          </span>
        </button>

        {/* ── Dropdown ── */}
        {open && (
          <div
            className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg shadow-stone-900/10 dark:border-stone-600 dark:bg-gray-900"
            role="presentation"
          >
            <div className="border-b border-stone-200 bg-stone-50 p-2 dark:border-stone-600 dark:bg-gray-800/90">
              <label className="sr-only" htmlFor="chord-search-filter">Search chords</label>
              <input
                ref={searchInputRef}
                id="chord-search-filter"
                type="search"
                role="combobox"
                aria-label="Search chords"
                aria-expanded
                aria-controls={listId}
                aria-autocomplete="list"
                autoComplete="off"
                placeholder={'Chord name or e.g. Am · Cmaj7 · G7'}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={onSearchKeyDown}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 shadow-inner focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900/10 dark:border-stone-600 dark:bg-gray-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-500 dark:focus:ring-stone-100/15"
              />
            </div>
            <ul id={listId} role="listbox" aria-label="Chord results" className="max-h-72 overflow-auto py-1">
              {filtered.length === 0 && (
                <li className="px-4 py-3 text-sm text-stone-500 dark:text-stone-400">
                  {'No chords match "' + query.trim() + '".'}
                </li>
              )}
              {filtered.map((opt, i) => {
                const prev = filtered[i - 1];
                const showGroup = i === 0 || (prev != null && opt.groupLabel !== prev.groupLabel);
                const tonicHint = parsedQuery.rootLabel != null ? (
                  <span className="mt-1.5 block text-[11px] leading-snug text-sky-700 dark:text-sky-400">
                    {'Root → ' + parsedQuery.rootLabel + '; also selects this chord.'}
                  </span>
                ) : null;
                const pickAria = parsedQuery.rootLabel != null
                  ? opt.label + '. Sets root to ' + parsedQuery.rootLabel + ' and this chord.'
                  : undefined;
                return (
                  <li key={opt.value} className="list-none">
                    {showGroup && (
                      <div className="bg-stone-50/90 px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400 dark:bg-gray-800 dark:text-stone-500">
                        {opt.groupLabel}
                      </div>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={value === opt.value}
                      aria-label={pickAria}
                      className={
                        'flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors ' +
                        (i === highlight ? 'bg-stone-100 dark:bg-gray-800' : 'hover:bg-stone-50 dark:hover:bg-gray-800/80')
                      }
                      onMouseEnter={() => setHighlight(i)}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => commitPick(opt)}
                    >
                      <span className="min-w-0 flex-1">
                        <span className={'block text-sm font-medium ' + (i === highlight ? 'text-stone-900 dark:text-stone-100' : 'text-stone-800 dark:text-stone-200')}>
                          {opt.label}
                        </span>
                        <span className="mt-1 block">
                          <ScaleDegreeChips steps={opt.steps} />
                        </span>
                        {tonicHint}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  },
);

export default ChordSearchCombobox;
