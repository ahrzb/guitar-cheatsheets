import type { TwoStringPatternSortMode } from '../utils/scalePatternRelabel';

type TwoStringPatternSortToggleProps = {
  value: TwoStringPatternSortMode;
  onChange: (v: TwoStringPatternSortMode) => void;
  className?: string;
};

/** Scales page: order two-string pattern boxes by scale degree vs bottom-string sounding pitch. */
export default function TwoStringPatternSortToggle({
  value,
  onChange,
  className = '',
}: TwoStringPatternSortToggleProps) {
  const shell = `inline-flex shrink-0 rounded-md border border-stone-200/80 bg-stone-50/80 p-0.5 dark:border-stone-600 dark:bg-gray-800/80 ${className}`;

  const btn = (active: boolean) =>
    `rounded px-2 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/35 focus-visible:ring-offset-1 dark:focus-visible:ring-stone-300/35 ${
      active
        ? 'bg-white text-stone-900 shadow-sm ring-1 ring-stone-200/90 dark:bg-gray-700 dark:text-stone-100 dark:ring-stone-500'
        : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
    }`;

  return (
    <div role="radiogroup" aria-label="Sort two-string patterns by degree or pitch" className={shell}>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'degree'}
        title="Sort by scale degree of the first bottom-string note in each box (left to right in the diagram)"
        className={btn(value === 'degree')}
        onClick={() => onChange('degree')}
      >
        By degree
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'lowPitch'}
        title="Sort by sounding pitch (MIDI) of that note — register matters, not only scale degree"
        className={btn(value === 'lowPitch')}
        onClick={() => onChange('lowPitch')}
      >
        By pitch
      </button>
    </div>
  );
}
