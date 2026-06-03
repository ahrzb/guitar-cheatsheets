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
import type { FlatScaleOption } from '../data/scaleHierarchy';
import { parseScaleSearchCommand } from '../utils/scaleSearchCommand';
import { filterFlatScaleOptions } from '../utils/scaleSearchFilter';
import { ScaleDegreeChips } from './ScaleDegreeChips';

type ScaleSearchComboboxProps = {
  value: string;
  isCustom: boolean;
  customLabel?: string;
  flatOptions: FlatScaleOption[];
  onPick: (value: string, tonicPitchClass?: number) => void;
  containerClassName?: string;
  compact?: boolean;
  showSelectionCaption?: boolean;
  inputAriaLabel?: string;
  /** Set of bookmarked scale `value` keys. */
  favorites?: ReadonlySet<string>;
  /** Called when the user clicks the bookmark button on a row. */
  onToggleFavorite?: (value: string) => void;
};

export type ScaleSearchComboboxHandle = {
  /** Open the list and focus the search field. */
  focusPicker: () => void;
};

/** Searchable scale picker: native-select-style trigger; search + degree-colored rows in the list. */
const ScaleSearchCombobox = forwardRef<ScaleSearchComboboxHandle, ScaleSearchComboboxProps>(
  function ScaleSearchCombobox(
    {
      value,
      isCustom,
      customLabel = 'Custom (edited degrees)',
      flatOptions,
      onPick,
      containerClassName = 'relative w-full max-w-xl',
      compact = false,
      showSelectionCaption = true,
      inputAriaLabel = 'Search or choose a scale',
      favorites,
      onToggleFavorite,
    },
    ref,
  ) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      focusPicker: () => {
        setQuery('');
        setOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
      },
    }),
    [],
  );

  const selectedOption = useMemo(
    () => flatOptions.find((o: FlatScaleOption) => o.value === value),
    [flatOptions, value],
  );

  const displayLabel = isCustom ? customLabel : selectedOption?.label ?? 'Choose a scale…';

  const parsedQuery = useMemo(() => parseScaleSearchCommand(query), [query]);

  const filtered = useMemo(
    () => filterFlatScaleOptions(flatOptions, parsedQuery.scaleSearchQuery),
    [flatOptions, parsedQuery.scaleSearchQuery],
  );

  /** Filtered list with bookmarked scales pinned to a "Bookmarks" section at the top. */
  const listItems = useMemo(() => {
    if (!favorites || favorites.size === 0) return filtered;
    const pinned = filtered
      .filter(o => favorites.has(o.value))
      .map(o => ({ ...o, groupLabel: 'Bookmarks' }));
    if (pinned.length === 0) return filtered;
    return [...pinned, ...filtered];
  }, [filtered, favorites]);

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
    (opt: FlatScaleOption) => {
      const { tonicPitchClass } = parseScaleSearchCommand(query);
      if (tonicPitchClass !== null) {
        onPick(opt.value, tonicPitchClass);
      } else {
        onPick(opt.value);
      }
      setOpen(false);
      setQuery('');
    },
    [onPick, query],
  );

  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
      e.preventDefault();
      return;
    }
    const maxH = Math.max(0, listItems.length - 1);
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
    if (e.key === 'Enter' && listItems[highlight]) {
      commitPick(listItems[highlight]);
      e.preventDefault();
    }
  };

  const listId = 'scale-search-listbox';
  const triggerPad = compact ? 'py-2 pl-3 pr-3' : 'py-2.5 pl-4 pr-3';

  return (
    <div ref={containerRef} className={containerClassName}>
      <button
        type="button"
        className={
          'flex w-full items-center gap-2 rounded-xl border border-stone-200/90 bg-white text-left text-sm text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow ' +
          'hover:border-stone-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/15 focus-visible:ring-offset-2 ' +
          'dark:border-stone-600 dark:bg-gray-900 dark:text-stone-100 dark:hover:border-stone-500 dark:focus-visible:ring-stone-100/25 dark:focus-visible:ring-offset-gray-950 ' +
          triggerPad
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
              if (o) return false;
              setQuery('');
              return true;
            });
          }
        }}
      >
        <span className="min-w-0 flex-1 truncate font-medium">{displayLabel}</span>
        {selectedOption && !isCustom ? (
          <span className="hidden shrink-0 sm:flex">
            <ScaleDegreeChips steps={selectedOption.steps} />
          </span>
        ) : null}
        <span
          className="shrink-0 text-stone-400 tabular-nums dark:text-stone-500"
          aria-hidden
        >
          {open ? '▴' : '▾'}
        </span>
      </button>

      {showSelectionCaption && !open && !isCustom && selectedOption && (
        <p className="mt-1.5 truncate text-xs text-stone-500 dark:text-stone-400" title={selectedOption.groupLabel}>
          <span className="text-stone-400 dark:text-stone-500">{'Selected · '}</span>
          {selectedOption.groupLabel}
        </p>
      )}

      {open && (
        <div
          className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg shadow-stone-900/10 dark:border-stone-600 dark:bg-gray-900"
          role="presentation"
        >
          <div className="border-b border-stone-200 bg-stone-50 p-2 dark:border-stone-600 dark:bg-gray-800/90">
            <label className="sr-only" htmlFor="scale-search-filter">
              {inputAriaLabel}
            </label>
            <input
              ref={searchInputRef}
              id="scale-search-filter"
              type="search"
              role="combobox"
              aria-label={inputAriaLabel}
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder={'Name, family, mode… or e.g. F# · F#m · C dorian'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 shadow-inner focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900/10 dark:border-stone-600 dark:bg-gray-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-500 dark:focus:ring-stone-100/15"
            />
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-label="Scale results"
            className="max-h-72 overflow-auto py-1"
          >
            {listItems.length === 0 && (
              <li className="px-4 py-3 text-sm text-stone-500 dark:text-stone-400">
                {'No scales match "' + query.trim() + '".'}
              </li>
            )}
            {listItems.map((opt: FlatScaleOption, i: number) => {
              const prev = listItems[i - 1];
              const showGroup = i === 0 || (prev != null && opt.groupLabel !== prev.groupLabel);
              const isFav = favorites?.has(opt.value) ?? false;
              const tonicHint =
                parsedQuery.tonicLabel != null ? (
                  <span className="mt-1.5 block text-[11px] leading-snug text-sky-700 dark:text-sky-400">
                    {'Root → ' + parsedQuery.tonicLabel + '; also selects this scale.'}
                  </span>
                ) : null;
              const pickAria =
                parsedQuery.tonicLabel != null
                  ? opt.label + '. Sets root to ' + parsedQuery.tonicLabel + ' and this scale.'
                  : undefined;
              return (
                <li key={opt.value + '::' + i} className="list-none">
                  {showGroup && (
                    <div className="bg-stone-50/90 px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400 dark:bg-gray-800 dark:text-stone-500">
                      {opt.groupLabel}
                    </div>
                  )}
                  <div
                    className={'flex items-start transition-colors ' + (i === highlight ? 'bg-stone-100 dark:bg-gray-800' : 'hover:bg-stone-50 dark:hover:bg-gray-800/80')}
                    onMouseEnter={() => setHighlight(i)}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={value === opt.value}
                      aria-label={pickAria}
                      className="flex min-w-0 flex-1 items-start gap-2 px-3 py-2.5 text-left"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => commitPick(opt)}
                    >
                      <span className="min-w-0 flex-1">
                        <span
                          className={'block text-sm font-medium ' + (i === highlight ? 'text-stone-900 dark:text-stone-100' : 'text-stone-800 dark:text-stone-200')}
                        >
                          {opt.label}
                        </span>
                        <span className="mt-1 block">
                          <ScaleDegreeChips steps={opt.steps} />
                        </span>
                        {tonicHint}
                      </span>
                    </button>
                    {onToggleFavorite && (
                      <button
                        type="button"
                        aria-label={isFav ? 'Remove bookmark' : 'Bookmark this scale'}
                        className={'shrink-0 self-center px-3 py-2.5 transition-colors ' + (isFav ? 'text-amber-400 hover:text-amber-500 dark:hover:text-amber-300' : 'text-stone-300 hover:text-amber-400 dark:text-stone-600 dark:hover:text-amber-400')}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => { e.stopPropagation(); onToggleFavorite(opt.value); }}
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M5 3h14a1 1 0 0 1 1 1v17l-8-4-8 4V4a1 1 0 0 1 1-1z" />
                        </svg>
                      </button>
                    )}
                  </div>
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

export default ScaleSearchCombobox;
