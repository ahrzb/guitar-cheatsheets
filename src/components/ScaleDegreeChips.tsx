import { DEGREE_COLORS, SEMITONE_TO_DEGREE_LABEL } from '../utils/musicDegrees';

/** Small degree labels colored like the fretboard / `musicDegrees` palette. */
export function ScaleDegreeChips({ steps }: { steps: number[] }) {
  const sorted = [...new Set(steps)].sort((a, b) => a - b);
  return (
    <span className="flex flex-wrap items-center gap-0.5" aria-hidden>
      {sorted.map((st) => {
        const lab = SEMITONE_TO_DEGREE_LABEL[st] ?? '?';
        const palette = DEGREE_COLORS[lab] ?? 'bg-stone-500 text-white';
        return (
          <span
            key={st}
            className={`inline-flex min-w-[1.125rem] justify-center rounded px-1 py-px font-mono text-[9px] font-bold leading-none tabular-nums ring-1 ring-black/10 dark:ring-white/15 ${palette}`}
          >
            {lab}
          </span>
        );
      })}
    </span>
  );
}
