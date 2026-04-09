type LabelKind = 'degrees' | 'notes';

type FretboardLabelModeToggleProps = {
  value: LabelKind;
  onChange: (v: LabelKind) => void;
  className?: string;
  variant?: 'default' | 'minimal';
};

/**
 * Segmented control: show scale degrees vs pitch names on fretboards.
 * @param {'default' | 'minimal'} variant
 */
export default function FretboardLabelModeToggle({
  value,
  onChange,
  className = '',
  variant = 'default',
}: FretboardLabelModeToggleProps) {
  const isMinimal = variant === 'minimal';

  const shell = isMinimal
    ? `inline-flex shrink-0 rounded-md border border-stone-200/80 bg-stone-50/80 p-0.5 dark:border-stone-600 dark:bg-gray-800/80 ${className}`
    : `flex w-full max-w-md rounded-xl border border-stone-200/90 bg-stone-100 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] dark:border-stone-600 dark:bg-gray-800 ${className}`;

  const btn = (active: boolean) =>
    isMinimal
      ? `
          rounded px-2 py-1 text-[11px] font-medium tabular-nums transition-colors
          focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/35 focus-visible:ring-offset-1
          dark:focus-visible:ring-stone-300/35
          ${active
            ? 'bg-white text-stone-900 shadow-sm ring-1 ring-stone-200/90 dark:bg-gray-700 dark:text-stone-100 dark:ring-stone-500'
            : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'}
        `
      : `
          flex-1 rounded-lg px-3 py-2 text-left text-xs font-semibold tracking-tight transition-all duration-200 ease-out
          focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/70 focus-visible:ring-offset-2
          dark:focus-visible:ring-gray-300/50
          ${active
            ? 'bg-white text-gray-900 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.06] dark:bg-gray-700 dark:text-stone-100 dark:ring-stone-500'
            : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'}
        `;

  return (
    <div role="radiogroup" aria-label="Fretboard labels" className={shell}>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'degrees'}
        title="Show 1, ♭3, 5, … on fretboards"
        className={btn(value === 'degrees')}
        onClick={() => onChange('degrees')}
      >
        {isMinimal ? 'Degrees' : 'Scale degrees only'}
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'notes'}
        title={
          isMinimal
            ? 'Show note names (uses key from the scale strip)'
            : 'Show pitch names using the key from the scale strip'
        }
        className={btn(value === 'notes')}
        onClick={() => onChange('notes')}
      >
        {isMinimal ? 'Notes' : 'Note names'}
      </button>
    </div>
  );
}
