import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { FlatScaleOption } from '../data/scaleHierarchy';
import { filterFlatScaleOptions } from '../utils/scaleSearchFilter';
import { ScaleDegreeChips } from './ScaleDegreeChips';

type ReferenceScaleSearchComboboxProps = {
  value: string;
  isCustom: boolean;
  flatOptions: FlatScaleOption[];
  onPick: (value: string) => void;
  onClear: () => void;
  containerClassName?: string;
  inputAriaLabel?: string;
  continuation?: ReactNode;
};

const LIST_HEAD_ROWS = 1;

/**
 * Triads reference scale: Reference On/Off + select-style scale trigger; dropdown has search,
 * “No key context”, and degree-colored scale rows (matches `ScaleDegreeChips` / fretboard).
 */
export default function ReferenceScaleSearchCombobox({
  value,
  isCustom,
  flatOptions,
  onPick,
  onClear,
  containerClassName = 'relative w-full max-w-xl',
  inputAriaLabel = 'Search or choose a reference scale',
  continuation,
}: ReferenceScaleSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => flatOptions.find((o) => o.value === value),
    [flatOptions, value],
  );

  const triggerLabel = isCustom
    ? 'Choose reference scale…'
    : (selectedOption?.label ?? 'Choose reference scale…');

  const filtered = useMemo(
    () => filterFlatScaleOptions(flatOptions, query),
    [flatOptions, query],
  );

  useEffect(() => {
    if (!open) return;
    setHighlight(filtered.length > 0 ? LIST_HEAD_ROWS : 0);
  }, [query, open, filtered.length]);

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
    (opt: FlatScaleOption) => {
      onPick(opt.value);
      setOpen(false);
      setQuery('');
    },
    [onPick],
  );

  const closeAndClearQuery = () => {
    setOpen(false);
    setQuery('');
  };

  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      closeAndClearQuery();
      e.preventDefault();
      return;
    }
    const head = LIST_HEAD_ROWS;
    const maxH = Math.max(0, head + filtered.length - 1);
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
    if (e.key === 'Enter') {
      if (highlight === 0) {
        onClear();
        closeAndClearQuery();
        e.preventDefault();
        return;
      }
      const opt = filtered[highlight - head];
      if (opt) {
        commitPick(opt);
        e.preventDefault();
      }
    }
  };

  const listId = 'reference-scale-search-listbox';
  const hasContinuation = continuation != null;
  const shellClass = `${
    hasContinuation ? '' : 'overflow-hidden '
  }rounded-xl border border-stone-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:border-stone-300 dark:border-stone-600 dark:hover:border-stone-500`;
  const stripRowClass = hasContinuation ? ' min-h-11' : '';

  return (
    <div ref={containerRef} className={containerClassName}>
      <div
        className={
          hasContinuation
            ? `flex w-full min-w-0 flex-row items-stretch${stripRowClass} ${shellClass}`
            : `flex w-full min-w-0 ${shellClass}`
        }
      >
        <div className="flex min-w-0 flex-1">
          <button
            type="button"
            aria-pressed={isCustom}
            title={
              isCustom
                ? 'No reference scale — open picker to choose one'
                : 'Reference scale is on — click to clear (same as Off)'
            }
            onClick={() => {
              if (isCustom) {
                setOpen(true);
                setQuery('');
                return;
              }
              onClear();
            }}
            className={`
            flex min-w-[5.5rem] max-w-[7rem] shrink-0 flex-col items-stretch justify-center overflow-hidden rounded-l-xl border-r border-stone-200 px-2.5 text-left transition-colors
            dark:border-stone-600
            ${isCustom
              ? 'bg-stone-200/90 text-stone-800 dark:bg-stone-700/90 dark:text-stone-100'
              : 'bg-emerald-50 text-emerald-950 hover:bg-emerald-100/90 dark:bg-emerald-950/35 dark:text-emerald-100 dark:hover:bg-emerald-900/45'}
          `}
          >
            <span className="text-[9px] font-bold uppercase tracking-wide text-stone-600 dark:text-stone-400">
              Reference
            </span>
            <span
              className={`truncate text-[11px] font-semibold leading-tight ${
                isCustom ? 'text-stone-700 dark:text-stone-200' : 'text-emerald-900 dark:text-emerald-100'
              }`}
            >
              {isCustom ? 'Off' : 'On'}
            </span>
          </button>
          <div className="relative min-w-0 flex-1 overflow-hidden bg-white dark:bg-gray-900">
            <button
              type="button"
              className={
                `flex w-full min-w-0 items-center gap-2 text-left text-sm transition-colors ` +
                (hasContinuation ? 'min-h-11 py-2 pl-3 pr-10 ' : 'py-3 pl-3 pr-10 ') +
                `text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-stone-900/12 ` +
                `dark:text-stone-100 dark:focus-visible:ring-stone-100/18 ` +
                `${hasContinuation ? '' : 'rounded-r-xl'}`
              }
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-controls={open ? listId : undefined}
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
                    if (o) {
                      setQuery('');
                      return false;
                    }
                    setQuery('');
                    return true;
                  });
                }
              }}
            >
              <span
                className={`min-w-0 flex-1 truncate font-medium ${
                  isCustom ? 'text-stone-500 dark:text-stone-400' : ''
                }`}
              >
                {triggerLabel}
              </span>
              {selectedOption && !isCustom ? (
                <span className="hidden shrink-0 sm:flex">
                  <ScaleDegreeChips steps={selectedOption.steps} />
                </span>
              ) : null}
              <span
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-400 tabular-nums dark:text-stone-500"
                aria-hidden
              >
                {open ? '▴' : '▾'}
              </span>
            </button>
          </div>
        </div>
        {hasContinuation && (
          <>
            <div
              className="w-px shrink-0 self-stretch bg-stone-200 dark:bg-stone-600"
              aria-hidden
            />
            <div className="flex shrink-0 flex-row items-stretch self-stretch">
              {continuation}
            </div>
          </>
        )}
      </div>

      {open && (
        <div
          className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg shadow-stone-900/10 dark:border-stone-600 dark:bg-gray-900"
          role="presentation"
        >
          <div className="border-b border-stone-200 bg-stone-50 p-2 dark:border-stone-600 dark:bg-gray-800/90">
            <label className="sr-only" htmlFor="reference-scale-search-filter">
              {inputAriaLabel}
            </label>
            <input
              ref={searchInputRef}
              id="reference-scale-search-filter"
              type="search"
              role="combobox"
              aria-label={inputAriaLabel}
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder="Search by name, family, mode…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 shadow-inner focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900/10 dark:border-stone-600 dark:bg-gray-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-500 dark:focus:ring-stone-100/15"
            />
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-label="Reference scale results"
            className="max-h-72 overflow-auto py-1"
          >
            <li className="list-none">
              <button
                type="button"
                role="option"
                aria-selected={isCustom}
                className={`flex w-full flex-col items-start gap-0.5 border-b border-stone-100 px-3 py-2.5 text-left transition-colors hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-gray-800 ${
                  highlight === 0 ? 'bg-stone-100 dark:bg-gray-800' : ''
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlight(0)}
                onClick={() => {
                  onClear();
                  closeAndClearQuery();
                }}
              >
                <span className="font-semibold text-stone-800 dark:text-stone-100">No key context</span>
                <span className="max-w-full text-xs leading-snug text-stone-500 dark:text-stone-400">
                  Clear reference scale (same as Reference → Off)
                </span>
              </button>
            </li>
            {filtered.length === 0 && (
              <li className="px-4 py-3 text-sm text-stone-500 dark:text-stone-400">
                No scales match “{query.trim()}”.
              </li>
            )}
            {filtered.map((opt: FlatScaleOption, i: number) => {
              const prev = filtered[i - 1];
              const showGroup = i === 0 || (prev != null && opt.groupLabel !== prev.groupLabel);
              const row = LIST_HEAD_ROWS + i;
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
                    className={`
                      flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors
                      ${row === highlight ? 'bg-stone-100 dark:bg-gray-800' : 'hover:bg-stone-50 dark:hover:bg-gray-800/80'}
                    `}
                    onMouseEnter={() => setHighlight(row)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => commitPick(opt)}
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-sm font-medium ${
                          row === highlight
                            ? 'text-stone-900 dark:text-stone-100'
                            : 'text-stone-800 dark:text-stone-200'
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span className="mt-1 block">
                        <ScaleDegreeChips steps={opt.steps} />
                      </span>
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
}
