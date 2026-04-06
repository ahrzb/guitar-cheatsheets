/** Heroicons-style 24×24 stroke icons for primary nav */

const cls = 'h-5 w-5 shrink-0';

export function ScalesNavIcon({ className = cls }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 19V9l10-3v10M9 9l10-3"
      />
    </svg>
  );
}

/** Three stacked tones — triad / chord harmony */
export function TriadsNavIcon({ className = cls }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.429 9.75 12 6.269l5.571 3.481M6.429 14.25 12 17.731l5.571-3.481M12 6.269v11.462M6 12.75v6m12-6v6"
      />
    </svg>
  );
}
