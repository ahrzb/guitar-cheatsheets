import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import { DEGREE_COLORS } from '../utils/musicDegrees';
import {
  CHROMATIC_DEGREE_SLOTS,
  type ChromaticDegreeSlot,
} from '../utils/chromaticDegreeLabels';

const TOOLTIP_HOVER_MS = 900;

type ScaleAndDegreePickerProps = {
  chromaticSlots?: readonly ChromaticDegreeSlot[];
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

type DegreeSlotProps = {
  tip: string;
  ariaLabel: string;
  ariaPressed: boolean;
  noteRowClass: string;
  btnVisual: string;
  locked: boolean;
  label: string;
  note: string;
  onActivate: () => void;
};

function DegreeSlot({
  tip,
  ariaLabel,
  ariaPressed,
  noteRowClass,
  btnVisual,
  locked,
  label,
  note,
  onActivate,
}: DegreeSlotProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);

  const clearTimer = () => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const scheduleOpen = () => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      const el = wrapRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setAnchor({ x: r.left + r.width / 2, y: r.top });
      setOpen(true);
    }, TOOLTIP_HOVER_MS);
  };

  const hide = () => {
    clearTimer();
    setOpen(false);
    setAnchor(null);
  };

  const tooltip =
    open &&
    anchor &&
    createPortal(
      <div
        role="tooltip"
        className="pointer-events-none fixed z-[9999] w-max max-w-[min(18rem,calc(100vw-1.5rem))] rounded-md border border-stone-600/90 bg-stone-900 px-2.5 py-2 text-left text-[11px] leading-snug text-stone-100 shadow-xl dark:border-stone-500 dark:bg-stone-800 dark:text-stone-50"
        style={{
          left: anchor.x,
          top: anchor.y,
          transform: 'translate(-50%, calc(-100% - 8px))',
        }}
      >
        {tip}
      </div>,
      document.body,
    );

  return (
    <>
      <div
        ref={wrapRef}
        className="flex min-w-[2rem] flex-1 basis-0 flex-col items-center gap-1"
        onMouseEnter={scheduleOpen}
        onMouseLeave={hide}
      >
        <span
          className={`flex h-4 w-full items-center justify-center text-center font-mono text-[10px] leading-none tabular-nums ${noteRowClass}`}
          aria-hidden
        >
          {note}
        </span>
        <button
          type="button"
          disabled={locked}
          aria-pressed={ariaPressed}
          aria-label={ariaLabel}
          onClick={() => onActivate()}
          className={`
                    w-full min-w-0 rounded-lg border px-0.5 py-2 text-center font-mono text-xs font-bold leading-none
                    transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 focus-visible:ring-offset-2 dark:focus-visible:ring-emerald-400/45 dark:focus-visible:ring-offset-gray-950
                    ${locked ? 'cursor-default' : 'cursor-pointer'}
                    ${btnVisual}
                  `}
        >
          {label}
        </button>
      </div>
      {tooltip}
    </>
  );
}

/** Chromatic columns (pitch above degree) + modal arrows. Pair with scale search directly above on the page. */
export default function ScaleAndDegreePicker({
  chromaticSlots = CHROMATIC_DEGREE_SLOTS,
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
                ? 'cursor-pointer text-neutral-900 hover:bg-stone-900/5 dark:text-stone-200 dark:hover:bg-stone-100/10'
                : 'cursor-not-allowed text-stone-400 opacity-45 dark:text-stone-600'}
            `}
          >
            <ModeNavTriangle dir="left" />
          </button>
          {chromaticSlots.map(({ st, label, hint }: ChromaticDegreeSlot) => {
            const inScale = activeSteps.has(st);
            const context = contextSteps?.has(st) ?? false;
            const locked = st === 0;
            const note = PITCH_CLASS_NAMES[(tonicPitchClass + st) % 12] ?? '';
            const hintSuffix = hint ? ` · ${hint}` : '';
            const tip = locked
              ? `Root: always in scale (amber degree color). Same as root dot on the fretboard${hintSuffix}.`
              : inScale
                ? `In scale — degree color matches two-string / scale strip. Click → context only (slate), not in scale formula${hintSuffix}. ${label} = ${note}`
                : context
                  ? `Context only (slate) — shown as slate reference dot, not a scale degree. Click → off (hidden)${hintSuffix}. ${label} = ${note}`
                  : `Off — not shown on fretboard. Click → add to scale (emerald)${hintSuffix}. ${label} = ${note}`;
            const ariaLabel = locked
              ? `Root ${label}, pitch ${note}; always in scale`
              : inScale
                ? `${label} (${note}): in scale; activates context-only mode when clicked`
                : context
                  ? `${label} (${note}): context only, not in scale; click to hide from fretboard`
                  : `${label} (${note}): off; click to add to scale`;
            const noteRowClass =
              locked || inScale
                ? 'font-semibold text-emerald-900 dark:text-emerald-300'
                : context
                  ? 'font-medium text-slate-600 dark:text-slate-400'
                  : 'font-normal text-stone-400/80 dark:text-stone-600';
            const ariaPressed = locked || inScale;
            const inScalePal = DEGREE_COLORS[label] ?? 'bg-emerald-600 text-white';
            const btnVisual = locked
              ? `${DEGREE_COLORS['1']} border border-amber-800/90 shadow-sm ring-2 ring-amber-400 ring-offset-1 ring-offset-white dark:border-amber-400/80 dark:ring-amber-400 dark:ring-offset-gray-950`
              : inScale
                ? `${inScalePal} border border-black/20 shadow-sm dark:border-white/20`
                : context
                  ? 'border-2 border-slate-400 bg-slate-500 text-white shadow-sm dark:border-slate-400 dark:bg-slate-600 dark:text-white'
                  : 'border-2 border-dashed border-stone-300 bg-stone-50 text-stone-500 hover:border-stone-400 hover:bg-stone-100/80 dark:border-stone-600 dark:bg-stone-950/70 dark:text-stone-500 dark:hover:border-stone-500 dark:hover:bg-stone-900/80';
            return (
              <DegreeSlot
                key={st}
                tip={tip}
                ariaLabel={ariaLabel}
                ariaPressed={ariaPressed}
                noteRowClass={noteRowClass}
                btnVisual={btnVisual}
                locked={locked}
                label={label}
                note={note}
                onActivate={() => onCycleStep?.(st)}
              />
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
                ? 'cursor-pointer text-neutral-900 hover:bg-stone-900/5 dark:text-stone-200 dark:hover:bg-stone-100/10'
                : 'cursor-not-allowed text-stone-400 opacity-45 dark:text-stone-600'}
            `}
          >
            <ModeNavTriangle dir="right" />
          </button>
        </div>
      </div>

      {parseError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{parseError}</p>}
    </div>
  );
}
