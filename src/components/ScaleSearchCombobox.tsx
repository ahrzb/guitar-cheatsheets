import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { FlatScaleOption } from '../data/scaleHierarchy';

function normalizeQuery(s: string) {
  return s.trim().toLowerCase();
}

/** Every word in query must appear somewhere in searchText. */
function optionMatches(option: FlatScaleOption, queryRaw: string) {
  const q = normalizeQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => option.searchText.includes(w));
}

type ScaleSearchComboboxProps = {
  value: string;
  isCustom: boolean;
  customLabel?: string;
  flatOptions: FlatScaleOption[];
  onPick: (value: string) => void;
  containerClassName?: string;
  compact?: boolean;
  showSelectionCaption?: boolean;
  inputAriaLabel?: string;
};

/** Searchable scale picker: type to filter by name, group, or aliases. */
export default function ScaleSearchCombobox({
  value,
  isCustom,
  customLabel = 'Custom (edited degrees)',
  flatOptions,
  onPick,
  containerClassName = 'relative w-full max-w-xl',
  compact = false,
  showSelectionCaption = true,
  inputAriaLabel = 'Search or choose a scale',
}: ScaleSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => flatOptions.find((o: FlatScaleOption) => o.value === value),
    [flatOptions, value],
  );

  const displayLabel = isCustom ? customLabel : selectedOption?.label ?? 'Choose…';

  const filtered = useMemo(() => {
    return flatOptions.filter((o: FlatScaleOption) => optionMatches(o, query));
  }, [flatOptions, query]);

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
    (opt: FlatScaleOption) => {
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
    if (e.key === 'Enter' && filtered[highlight]) {
      commitPick(filtered[highlight]);
      e.preventDefault();
    }
  };

  const listId = 'scale-search-listbox';

  const inputPadding = compact ? 'py-2' : 'py-3';

  return (
    <div ref={containerRef} className={containerClassName}>
      <div className="relative">
        <input
          ref={inputRef}
          id="scale-search-input"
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
            `w-full rounded-xl border border-stone-200/90 bg-white pl-4 pr-11 text-sm text-stone-900 placeholder:text-stone-500
            shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow
            focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:ring-offset-2
            hover:border-stone-300 dark:border-stone-600 dark:bg-gray-900 dark:text-stone-100 dark:placeholder:text-stone-500
            dark:focus:border-stone-500 dark:focus:ring-stone-100/25 dark:focus:ring-offset-gray-950 dark:hover:border-stone-500 ` +
            inputPadding
          }
        />
        <span
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-400 dark:text-stone-500"
          aria-hidden
        >
          ⌕
        </span>
      </div>

      {showSelectionCaption && !open && !isCustom && selectedOption && (
        <p className="mt-1.5 truncate text-xs text-stone-500 dark:text-stone-400" title={selectedOption.groupLabel}>
          <span className="text-stone-400 dark:text-stone-500">Selected · </span>
          {selectedOption.groupLabel}
        </p>
      )}

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg shadow-stone-900/10"
        >
          {filtered.length === 0 && (
            <li className="px-4 py-3 text-sm text-stone-500 dark:text-stone-400">No scales match “{query.trim()}”.</li>
          )}
          {filtered.map((opt: FlatScaleOption, i: number) => {
            const prev = filtered[i - 1];
            const showGroup = i === 0 || (prev != null && opt.groupLabel !== prev.groupLabel);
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
                    flex w-full text-left px-4 py-2 text-sm transition-colors
                    ${i === highlight ? 'bg-stone-100 text-stone-900 dark:bg-gray-800 dark:text-stone-100' : 'text-stone-800 hover:bg-stone-50 dark:text-stone-200 dark:hover:bg-gray-800/80'}
                  `}
                  onMouseEnter={() => setHighlight(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitPick(opt)}
                >
                  {opt.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
