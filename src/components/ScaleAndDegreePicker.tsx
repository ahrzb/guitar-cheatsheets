import { PITCH_CLASS_NAMES } from '../utils/noteLabel';

type ChromaticSlot = { st: number; label: string; hint: string };

type ScaleAndDegreePickerProps = {
  chromaticSlots: ChromaticSlot[];
  activeSteps: Set<number>;
  contextSteps: Set<number>;
  onCycleStep?: (st: number) => void;
  onRotateMode?: (dir: 1 | -1) => void;
  parseError?: string | null;
  tonicPitchClass?: number;
};

/** Filled triangles (SVG) — Unicode ◀▶ can pick a colored emoji font on Windows. */
function ModeNavTriangle({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 10 10" aria-hidden>
      {dir === 'left' ? (
        <polygon points="2,5 8,1.5 8,8.5" fill="currentColor" />
      ) : (
        <polygon points="8,5 2,1.5 2,8.5" fill="currentColor" />
      )}
    </svg>
  );
}

/** Chromatic columns (pitch above degree) + modal arrows. Pair with scale search directly above on the page. */
export default function ScaleAndDegreePicker({
  chromaticSlots,
  activeSteps,
  contextSteps,
  onCycleStep,
  onRotateMode,
  parseError,
  tonicPitchClass = 0,
}: ScaleAndDegreePickerProps) {
  const modeRotateCount = [...activeSteps].filter((st) => st > 0).length;
  const canRotateMode = modeRotateCount >= 1 && onRotateMode;
  return (
    <div className="w-full min-w-0">
      <div
        className="w-full min-w-0 overflow-x-auto pb-0.5 [-webkit-overflow-scrolling:touch]"
        role="group"
        aria-label="Scale degrees and pitch classes from tonic"
      >
        <div className="flex w-full min-w-0 items-end gap-1">
          <button
            type="button"
            disabled={!canRotateMode}
            aria-label="Previous mode (same pitch classes, new tonic)"
            title="Previous mode — same notes on the fretboard, new root"
            onClick={() => onRotateMode?.(-1)}
            className={`
              flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent p-0
              transition-colors
              focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/35 focus-visible:ring-offset-2
              ${canRotateMode
                ? 'cursor-pointer text-neutral-900 hover:bg-stone-900/5'
                : 'cursor-not-allowed text-stone-400 opacity-45'}
            `}
          >
            <ModeNavTriangle dir="left" />
          </button>
          {chromaticSlots.map(({ st, label, hint }: ChromaticSlot) => {
            const inScale = activeSteps.has(st);
            const context = contextSteps?.has(st) ?? false;
            const locked = st === 0;
            const note = PITCH_CLASS_NAMES[(tonicPitchClass + st) % 12];
            const hintSuffix = hint ? ` · ${hint}` : '';
            const tip = locked
              ? `Root (always in scale)${hintSuffix}`
              : inScale
                ? `In scale — click for context note (gray)${hintSuffix}: ${label} (${note})`
                : context
                  ? `Context note — click to turn off${hintSuffix}: ${label} (${note})`
                  : `Not in scale — click to add${hintSuffix}: ${label} (${note})`;
            const noteRowClass = locked || inScale
              ? 'text-stone-700'
              : context
                ? 'text-stone-500'
                : 'text-stone-400';
            const ariaPressed = locked ? true : inScale ? true : context ? 'mixed' : false;
            const btnVisual =
              locked || inScale
                ? 'border-stone-900 bg-stone-900 text-white'
                : context
                  ? 'border-slate-500 bg-slate-500 text-white'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400 hover:bg-white';
            return (
              <div
                key={st}
                className="flex min-w-[2rem] flex-1 basis-0 flex-col items-center gap-1"
              >
                <span
                  className={`flex h-4 w-full items-center justify-center text-center font-mono text-[10px] font-semibold leading-none tabular-nums ${noteRowClass}`}
                  aria-hidden
                >
                  {note}
                </span>
                <button
                  type="button"
                  disabled={locked}
                  aria-pressed={ariaPressed}
                  title={tip}
                  onClick={() => onCycleStep?.(st)}
                  className={`
                    w-full min-w-0 rounded-lg border px-0.5 py-2 text-center font-mono text-xs font-bold leading-none
                    transition-colors
                    ${locked ? 'cursor-default ring-1 ring-stone-400 ring-inset' : 'cursor-pointer'}
                    ${btnVisual}
                  `}
                >
                  {label}
                </button>
              </div>
            );
          })}
          <button
            type="button"
            disabled={!canRotateMode}
            aria-label="Next mode (same pitch classes, new tonic)"
            title="Next mode — same notes on the fretboard, new root"
            onClick={() => onRotateMode?.(1)}
            className={`
              flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent p-0
              transition-colors
              focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/35 focus-visible:ring-offset-2
              ${canRotateMode
                ? 'cursor-pointer text-neutral-900 hover:bg-stone-900/5'
                : 'cursor-not-allowed text-stone-400 opacity-45'}
            `}
          >
            <ModeNavTriangle dir="right" />
          </button>
        </div>
      </div>

      {parseError && <p className="mt-3 text-sm text-red-600">{parseError}</p>}
    </div>
  );
}
