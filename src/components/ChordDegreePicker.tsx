import { useMemo } from 'react';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import { DEGREE_COLORS } from '../utils/musicDegrees';
import { CHROMATIC_DEGREE_SLOTS } from '../utils/chromaticDegreeLabels';

// ── Shared sub-components (inlined from ScaleAndDegreePicker) ────────────────

function KeyTransposeChevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className="h-3 w-3 shrink-0" viewBox="0 0 12 12" aria-hidden>
      {dir === 'left' ? (
        <path d="M8 2L3.5 6 8 10V7.5h2.5a1 1 0 001-1v-1a1 1 0 00-1-1H8V2z" fill="currentColor" />
      ) : (
        <path d="M4 2l4.5 4L4 10V7.5H1.5a1 1 0 01-1-1v-1a1 1 0 011-1H4V2z" fill="currentColor" />
      )}
    </svg>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────

type ChordDegreePickerProps = {
  /** Semitone offsets currently in the chord (always includes 0). */
  activeSteps: ReadonlySet<number>;
  /** Toggle a degree in/out of the chord. Root (st=0) must be ignored by the handler. */
  onToggleStep: (st: number) => void;
  /** Transpose the root ±1 semitone (keeps the same interval set). */
  onTransposeKey: (dir: 1 | -1) => void;
  /** Directly set the root to any pitch class (clicking a note name button). */
  onPickRoot: (pc: number) => void;
  /** Pitch class of the current root (0-11). */
  tonicPitchClass: number;
};

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Two-row chord degree picker — mirrors the Scales page `ScaleAndDegreePicker`
 * but simplified for chords: no mode rotation, no context steps, no chord-quality row.
 *
 * Row 1: chromatic note names (clickable to re-root) + ±1 key-transpose chevrons.
 * Row 2: degree buttons (toggle in/out of chord) with root always locked on.
 */
export default function ChordDegreePicker({
  activeSteps,
  onToggleStep,
  onTransposeKey,
  onPickRoot,
  tonicPitchClass,
}: ChordDegreePickerProps) {
  const columns = useMemo(() =>
    CHROMATIC_DEGREE_SLOTS.map(({ st, label }) => {
      const inChord = activeSteps.has(st);
      const locked  = st === 0;
      const note    = PITCH_CLASS_NAMES[(tonicPitchClass + st) % 12] ?? '';

      const noteRowClass = locked || inChord
        ? 'font-semibold text-emerald-900 dark:text-emerald-300'
        : 'font-normal text-stone-400/80 dark:text-stone-600';

      const inChordPal = DEGREE_COLORS[label] ?? 'bg-emerald-600 text-white';
      const btnVisual  = locked
        ? inChordPal + ' border border-amber-800/90 shadow-sm ring-2 ring-amber-400 ring-offset-1 ring-offset-white dark:border-amber-400/80 dark:ring-amber-400 dark:ring-offset-gray-950'
        : inChord
          ? inChordPal + ' border border-black/20 shadow-sm dark:border-white/20'
          : 'border-2 border-dashed border-stone-300 bg-stone-50 text-stone-500 hover:border-stone-400 hover:bg-stone-100/80 dark:border-stone-600 dark:bg-stone-950/70 dark:text-stone-500 dark:hover:border-stone-500 dark:hover:bg-stone-900/80';

      return { st, label, note, noteRowClass, btnVisual, locked, inChord };
    }),
  [activeSteps, tonicPitchClass]);

  // Shared column track: [left-chevron] [spacer] [×12 degree cols] [spacer] [right-chevron]
  const gridCols = '[grid-template-columns:1.75rem_1.75rem_repeat(12,minmax(0,1fr))_1.75rem_1.75rem]';

  const transposeBtn = (dir: -1 | 1, side: 'left' | 'right') => (
    <button
      type="button"
      aria-label={dir < 0 ? 'Transpose down one semitone' : 'Transpose up one semitone'}
      title={dir < 0 ? 'Transpose key down a semitone' : 'Transpose key up a semitone'}
      onClick={() => onTransposeKey(dir)}
      className="flex h-5 w-7 shrink-0 cursor-pointer items-center justify-center self-center rounded-md border-0 bg-transparent p-0 text-sky-900 transition-colors hover:bg-sky-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/40 focus-visible:ring-offset-2 dark:text-sky-300 dark:hover:bg-sky-400/10 dark:focus-visible:ring-sky-400/35 dark:focus-visible:ring-offset-gray-950"
    >
      <KeyTransposeChevron dir={side} />
    </button>
  );

  return (
    <div className="w-full min-w-0">
      <div
        className="w-full min-w-0 overflow-x-auto pb-0.5 [-webkit-overflow-scrolling:touch]"
        role="group"
        aria-label="Chord degrees and pitch classes"
      >
        <div className={'grid w-full min-w-0 gap-x-1 gap-y-1 ' + gridCols}>

          {/* ── Row 1: pitch names ── */}
          <div className="flex items-center justify-center">{transposeBtn(-1, 'left')}</div>
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          {columns.map(c => (
            <div key={'note-' + c.st} className="flex min-w-0 justify-center self-center">
              <button
                type="button"
                aria-label={'Set root to ' + c.note}
                title={'Set root to ' + c.note}
                onClick={() => onPickRoot((tonicPitchClass + c.st) % 12)}
                className={'flex h-4 w-full min-w-0 max-w-full items-center justify-center rounded px-0.5 text-center font-mono text-[10px] leading-none tabular-nums transition-colors hover:bg-sky-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/45 focus-visible:ring-offset-2 dark:focus-visible:ring-sky-400/40 dark:focus-visible:ring-offset-gray-950 dark:hover:bg-sky-400/10 ' + c.noteRowClass}
              >
                {c.note}
              </button>
            </div>
          ))}
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          <div className="flex items-center justify-center">{transposeBtn(1, 'right')}</div>

          {/* ── Row 2: degree buttons ── */}
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          {columns.map(c => (
            <div key={'deg-' + c.st} className="flex min-w-0 flex-col items-stretch self-end">
              <button
                type="button"
                disabled={c.locked}
                aria-pressed={c.inChord}
                aria-label={c.locked ? 'Root — always in chord' : (c.inChord ? c.label + ': in chord; click to remove' : c.label + ': not in chord; click to add')}
                onClick={() => { if (!c.locked) onToggleStep(c.st); }}
                className={'w-full min-w-0 rounded-lg border px-0.5 py-2 text-center font-mono text-xs font-bold leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 focus-visible:ring-offset-2 dark:focus-visible:ring-emerald-400/45 dark:focus-visible:ring-offset-gray-950 ' + (c.locked ? 'cursor-default ' : 'cursor-pointer ') + c.btnVisual}
              >
                {c.label}
              </button>
            </div>
          ))}
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />

        </div>
      </div>
    </div>
  );
}
