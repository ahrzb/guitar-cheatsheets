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

/** Sound waves — ear / dictation */
/** Three-note stack — triads */
export function TriadsNavIcon({ className = cls }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 17V7l5-2v10M7 7l5-2" />
      <circle cx={16} cy={8} r={1.75} fill="currentColor" stroke="none" />
      <circle cx={16} cy={12} r={1.75} fill="currentColor" stroke="none" />
      <circle cx={16} cy={16} r={1.75} fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Chord box — movable shapes / triads reference */
export function ShapesNavIcon({ className = cls }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      {/* Nut */}
      <line x1="5" y1="6" x2="5" y2="18" strokeWidth="2.5" strokeLinecap="round" />
      {/* Three string lines */}
      <line x1="5" y1="9"  x2="19" y2="9"  strokeLinecap="round" />
      <line x1="5" y1="13" x2="19" y2="13" strokeLinecap="round" />
      <line x1="5" y1="17" x2="19" y2="17" strokeLinecap="round" />
      {/* Three fret lines */}
      <line x1="9"  y1="6" x2="9"  y2="18" strokeLinecap="round" />
      <line x1="13" y1="6" x2="13" y2="18" strokeLinecap="round" />
      <line x1="17" y1="6" x2="17" y2="18" strokeLinecap="round" />
      {/* Dots — diagonal triad shape */}
      <circle cx="9"  cy="9"  r="2" fill="currentColor" stroke="none" />
      <circle cx="13" cy="13" r="2" fill="currentColor" stroke="none" />
      <circle cx="17" cy="17" r="2" fill="currentColor" stroke="none" />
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
