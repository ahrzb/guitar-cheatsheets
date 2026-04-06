import type { ThemePreference } from '../theme/ThemeProvider';
import { useTheme } from '../theme/ThemeProvider';

const OPTIONS: { id: ThemePreference; label: string; abbrev: string; title: string }[] = [
  { id: 'system', label: 'System', abbrev: 'S', title: 'Match system appearance' },
  { id: 'light', label: 'Light', abbrev: 'L', title: 'Light theme' },
  { id: 'dark', label: 'Dark', abbrev: 'D', title: 'Dark theme' },
];

type ThemeToggleProps = {
  /** Collapsed sidebar: compact vertical control. */
  compact?: boolean;
};

export default function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { preference, setPreference } = useTheme();

  if (compact) {
    return (
      <div
        className="flex flex-col gap-1"
        role="radiogroup"
        aria-label="Color theme"
      >
        {OPTIONS.map(({ id, abbrev, title }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={preference === id}
            title={title}
            onClick={() => setPreference(id)}
            className={`mx-auto flex h-7 w-7 items-center justify-center rounded text-[10px] font-bold leading-none transition-colors ${
              preference === id
                ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
            }`}
          >
            {abbrev}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Theme
      </div>
      <div
        className="flex min-w-0 rounded-lg border border-gray-200 bg-gray-100/80 p-0.5 dark:border-gray-600 dark:bg-gray-800/80"
        role="radiogroup"
        aria-label="Color theme"
      >
        {OPTIONS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={preference === id}
            onClick={() => setPreference(id)}
            className={`min-w-0 flex-1 truncate rounded-md px-1.5 py-1.5 text-center text-[10px] font-medium transition-colors sm:text-[11px] ${
              preference === id
                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:ring-gray-500'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
