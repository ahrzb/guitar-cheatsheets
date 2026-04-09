import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function Kbd({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={`rounded border border-stone-300 bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-stone-800 shadow-sm dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 ${className}`}
    >
      {children}
    </kbd>
  );
}

export default function HotkeysHelp() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-8">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          Keyboard shortcuts
        </h1>
        <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Press <Kbd>Shift</Kbd> <Kbd>/</Kbd> anytime (when focus is <strong>not</strong> in a text field) to open
          this page—the usual web pattern (same physical keys as typing <Kbd>?</Kbd> on a US QWERTY layout).
          Press <Kbd>Shift</Kbd> <Kbd>/</Kbd> again here to go back. Desktop apps often use <Kbd>F1</Kbd> for help
          instead.
        </p>
      </header>

      <section aria-label="Scales page shortcuts" className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
          Scales page
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Below work on{' '}
          <Link to="/scales" className="font-medium text-emerald-700 underline decoration-emerald-700/30 underline-offset-2 hover:decoration-emerald-700 dark:text-emerald-400 dark:decoration-emerald-400/35">
            Scales
          </Link>{' '}
          when focus is <strong>not</strong> in a text field. <Kbd>Ctrl</Kbd> and <Kbd>⌘</Kbd> are interchangeable.
        </p>
        <ul className="space-y-3 text-sm text-stone-800 dark:text-stone-200">
          <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="flex flex-wrap gap-1">
              <Kbd>←</Kbd> <Kbd>→</Kbd>
            </span>
            <span className="text-stone-600 dark:text-stone-400">Transpose root by one semitone.</span>
          </li>
          <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <Kbd>Space</Kbd>
            <span className="text-stone-600 dark:text-stone-400">Toggle fretboard labels: degrees ↔ note names.</span>
          </li>
          <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="flex flex-wrap gap-1">
              <Kbd>↑</Kbd> <Kbd>↓</Kbd>
            </span>
            <span className="text-stone-600 dark:text-stone-400">
              Previous / next mode with the <strong>same</strong> key center (interval pattern changes).
            </span>
          </li>
          <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="flex flex-wrap gap-1">
              <Kbd>Ctrl</Kbd> / <Kbd>⌘</Kbd>
              <span className="self-center text-stone-400">+</span>
              <Kbd>K</Kbd>
            </span>
            <span className="text-stone-600 dark:text-stone-400">
              Open the scale search and focus it (change catalog scale from the list). In the search field you
              can type a tonic and scale name together—for example <Kbd>F#</Kbd> for F# major, <Kbd>F#m</Kbd> for
              F# natural minor, or <Kbd className="px-1">C dorian</Kbd> for Dorian on C.
            </span>
          </li>
          <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="flex flex-wrap gap-1">
              <Kbd>Ctrl</Kbd>
              <span className="self-center text-stone-400">+</span>
              <Kbd>←</Kbd> <Kbd>→</Kbd>
            </span>
            <span className="text-stone-600 dark:text-stone-400">
              Parallel mode: same pitches on the fretboard, new root spelling (violet arrows in the UI).
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
