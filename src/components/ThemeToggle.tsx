import type { ThemePreference } from '../theme/ThemeProvider';
import { useTheme } from '../theme/ThemeProvider';

const iconClass = 'h-4 w-4 shrink-0';

function ThemeIcon({ kind, className = iconClass }: { kind: ThemePreference; className?: string }) {
  switch (kind) {
    case 'light':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
          />
        </svg>
      );
    case 'dark':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998z"
          />
        </svg>
      );
    case 'system':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0v.75a.75.75 0 0 1-.75.75H3.75A.75.75 0 0 1 3 6v-.75m18 0a.75.75 0 0 1-.75.75H3.75A.75.75 0 0 1 3 6"
          />
        </svg>
      );
    default:
      return null;
  }
}

const OPTIONS: { id: ThemePreference; title: string }[] = [
  { id: 'system', title: 'Match system appearance' },
  { id: 'light', title: 'Light theme' },
  { id: 'dark', title: 'Dark theme' },
];

const btnBase =
  'flex items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 dark:focus-visible:ring-amber-500/50 dark:focus-visible:ring-offset-gray-900';

type ThemeToggleProps = {
  /** Collapsed sidebar: compact vertical control. */
  compact?: boolean;
};

const compactIconClass = 'h-3.5 w-3.5 shrink-0';

export default function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { preference, setPreference } = useTheme();

  if (compact) {
    return (
      <div
        className="mx-auto flex w-fit flex-col items-center gap-0.5"
        role="radiogroup"
        aria-label="Color theme"
      >
        {OPTIONS.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={preference === id}
            title={title}
            onClick={() => setPreference(id)}
            className={`${btnBase} h-7 w-7 shrink-0 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-gray-900 ${
              preference === id
                ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
            }`}
          >
            <ThemeIcon kind={id} className={compactIconClass} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className="flex min-w-0 rounded-lg border border-gray-200 bg-gray-100/80 p-0.5 dark:border-gray-600 dark:bg-gray-800/80"
      role="radiogroup"
      aria-label="Color theme"
    >
      {OPTIONS.map(({ id, title }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={preference === id}
          title={title}
          onClick={() => setPreference(id)}
          className={`${btnBase} min-w-0 flex-1 px-2 py-2 ${
            preference === id
              ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:ring-gray-500'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
          }`}
        >
          <ThemeIcon kind={id} />
        </button>
      ))}
    </div>
  );
}
