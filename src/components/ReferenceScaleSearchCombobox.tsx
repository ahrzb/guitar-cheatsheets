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

type ReferenceScaleSearchComboboxProps = {
  value: string;
  isCustom: boolean;
  flatOptions: FlatScaleOption[];
  onPick: (value: string) => void;
  onClear: () => void;
  containerClassName?: string;
  inputAriaLabel?: string;
  /** Optional second row inside the same control (e.g. low-note filter after a scale is chosen). */
  continuation?: ReactNode;
};

const LIST_HEAD_ROWS = 1;

/**
 * Triads-style picker: left “Reference” segment (Off vs On) + searchable field showing the
 * selected scale name when active, and a list with an explicit “No key context” row at the top.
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
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => flatOptions.find((o) => o.value === value),
    [flatOptions, value],
  );

  /** When closed and a scale is selected, mirror the label in the text field (not only the left segment). */
  const inputValueClosed = isCustom ? '' : (selectedOption?.label ?? '');

  const filtered = useMemo(
    () => filterFlatScaleOptions(flatOptions, query),
    [flatOptions, query],
  );

  useEffect(() => {
    if (!open) return;
    setHighlight(filtered.length > 0 ? LIST_HEAD_ROWS : 0);
  }, [query, open, filtered.length]);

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

  const closeAndClearQuery = () => {
    setOpen(false);
    setQuery('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      setQuery('');
      e.preventDefault();
      return;
    }
    if (!open) return;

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
        inputRef.current?.blur();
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
  /** With continuation, avoid `overflow-hidden` so nested combobox lists (e.g. bass on A) are not clipped. */
  const shellClass = `${
    hasContinuation ? '' : 'overflow-hidden '
  }rounded-xl border border-stone-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:border-stone-300 dark:border-stone-600 dark:hover:border-stone-500`;

  return (
    <div ref={containerRef} className={containerClassName}>
      <div
        className={
          hasContinuation
            ? `flex w-full min-w-0 flex-row items-stretch ${shellClass}`
            : `flex w-full min-w-0 ${shellClass}`
        }
      >
        <div className="flex min-w-0 flex-1">
        <button
          type="button"
          aria-pressed={isCustom}
          title={
            isCustom
              ? 'No reference scale — click to focus search, or pick a scale from the list'
              : 'Reference scale is on — click to clear (name is shown in the field)'
          }
          onClick={() => {
            if (isCustom) {
              inputRef.current?.focus();
              setOpen(true);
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
          <input
            ref={inputRef}
            id="reference-scale-search-input"
            type="text"
            role="combobox"
            aria-label={inputAriaLabel}
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder={
              isCustom ? 'Type to search scales…' : 'Search or change scale…'
            }
            value={open ? query : inputValueClosed}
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
              `w-full border-0 bg-transparent py-3 pl-3 pr-10 text-sm text-stone-900 placeholder:text-stone-500 shadow-none ring-0
              rounded-none ${hasContinuation ? '' : 'rounded-r-xl'}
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
        </div>
        {hasContinuation && (
          <>
            <div
              className="w-px shrink-0 self-stretch bg-stone-200 dark:bg-stone-600"
              aria-hidden
            />
            <div className="flex min-h-0 min-w-0 flex-1 flex-row items-stretch self-stretch">
              {continuation}
            </div>
          </>
        )}
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg shadow-stone-900/10 dark:border-stone-600 dark:bg-gray-900"
        >
          <li className="list-none">
            <button
              type="button"
              role="option"
              aria-selected={isCustom}
              className={`flex w-full border-b border-stone-100 px-4 py-2.5 text-left text-sm text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-gray-800 ${
                highlight === 0 ? 'bg-stone-100 dark:bg-gray-800' : ''
              }`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHighlight(0)}
              onClick={() => {
                onClear();
                closeAndClearQuery();
                inputRef.current?.blur();
              }}
            >
              <span className="font-semibold text-stone-800 dark:text-stone-100">No key context</span>
              <span className="mt-0.5 block text-xs text-stone-500 dark:text-stone-400">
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
                    flex w-full text-left px-4 py-2 text-sm transition-colors
                    ${row === highlight
                      ? 'bg-stone-100 text-stone-900 dark:bg-gray-800 dark:text-stone-100'
                      : 'text-stone-800 hover:bg-stone-50 dark:text-stone-200 dark:hover:bg-gray-800/80'}
                  `}
                  onMouseEnter={() => setHighlight(row)}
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
