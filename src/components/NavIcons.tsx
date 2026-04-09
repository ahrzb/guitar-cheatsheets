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

/** Sound waves — ear / dictation */
/** Keyboard / help — shortcuts reference */
export function HelpNavIcon({ className = cls }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.436.326-.67.442-.745.361-1.45 1.096-1.45 1.896v.75M9 15h.008v.008H9V15Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0Z" />
    </svg>
  );
}

export function EarTrainingNavIcon({ className = cls }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 9v6h2.25L15 18V6l-4.5 3.75H8.25V9Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 8.25c1 1.5 1 4.5 0 6M18.75 6c2 2 2 10 0 12" />
    </svg>
  );
}
