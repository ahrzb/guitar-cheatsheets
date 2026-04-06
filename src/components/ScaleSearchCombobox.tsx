import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

function normalizeQuery(s) {
  return s.trim().toLowerCase();
}

/** Every word in query must appear somewhere in searchText. */
function optionMatches(option, queryRaw) {
  const q = normalizeQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => option.searchText.includes(w));
}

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
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedOption = useMemo(
    () => flatOptions.find((o) => o.value === value),
    [flatOptions, value],
  );

  const displayLabel = isCustom ? customLabel : selectedOption?.label ?? 'Choose…';

  const filtered = useMemo(() => {
    return flatOptions.filter((o) => optionMatches(o, query));
  }, [flatOptions, query]);

  useEffect(() => {
    if (!open) return;
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const commitPick = useCallback(
    (opt) => {
      onPick(opt.value);
      setOpen(false);
      setQuery('');
      inputRef.current?.blur();
    },
    [onPick],
  );

  const onKeyDown = (e) => {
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
            hover:border-stone-300 ` + inputPadding
          }
        />
        <span
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-medium"
          aria-hidden
        >
          ⌕
        </span>
      </div>

      {showSelectionCaption && !open && !isCustom && selectedOption && (
        <p className="mt-1.5 text-xs text-stone-500 truncate" title={selectedOption.groupLabel}>
          <span className="text-stone-400">Selected · </span>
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
            <li className="px-4 py-3 text-sm text-stone-500">No scales match “{query.trim()}”.</li>
          )}
          {filtered.map((opt, i) => {
            const showGroup = i === 0 || opt.groupLabel !== filtered[i - 1].groupLabel;
            return (
              <li key={opt.value} className="list-none">
                {showGroup && (
                  <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400 bg-stone-50/90">
                    {opt.groupLabel}
                  </div>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={value === opt.value}
                  className={`
                    flex w-full text-left px-4 py-2 text-sm transition-colors
                    ${i === highlight ? 'bg-stone-100 text-stone-900' : 'text-stone-800 hover:bg-stone-50'}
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
