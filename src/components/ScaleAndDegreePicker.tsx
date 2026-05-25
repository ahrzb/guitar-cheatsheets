import { useMemo, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import { DEGREE_COLORS } from '../utils/musicDegrees';
import {
  CHROMATIC_DEGREE_SLOTS,
  type ChromaticDegreeSlot,
} from '../utils/chromaticDegreeLabels';
import { computeChordQualities } from '../utils/chordQuality';

const TOOLTIP_HOVER_MS = 900;

type ScaleAndDegreePickerProps = {
  chromaticSlots?: readonly ChromaticDegreeSlot[];
  activeSteps: Set<number>;
  contextSteps: Set<number>;
  onCycleStep?: (st: number) => void;
  /** Same key center: new interval pattern; highlighted pitches on the fretboard change. */
  onRotateMode?: (dir: 1 | -1) => void;
  /** Same pitches on the fretboard: modal rotation plus tonic shift (new root spelling). */
  onRotateModeKeepPitches?: (dir: 1 | -1) => void;
  /** Transpose key only: ±1 semitone on tonic; scale degrees (mode) unchanged. */
  onTransposeKey?: (dir: 1 | -1) => void;
  /** Set tonic so this interval’s pitch becomes the new root (same mode, new key). */
  onPickKeyFromInterval?: (st: number) => void;
  /** Called when the user clicks a chord-quality button; argument is the root semitone. */
  onPlayChord?: (rootSt: number) => void;
  /** Called on mouseenter (rootSt) / mouseleave (null) of a chord-quality button. */
  onHoverChord?: (rootSt: number | null) => void;
  parseError?: string | null;
  tonicPitchClass?: number;
};

/** Semitone transpose — compact chevron (distinct from rotation controls). */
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

/**
 * Same key center — arc around a fixed anchor dot (pattern moves; root pitch stays).
 */
function FixedRootModeIcon({ dir }: { dir: 'left' | 'right' }) {
  const mirror = dir === 'left';
  return (
    <svg
      className={`h-3.5 w-3.5 shrink-0 ${mirror ? 'scale-x-[-1]' : ''}`}
      viewBox="0 0 20 20"
      aria-hidden
    >
      <circle cx="10" cy="16.5" r="1.85" fill="currentColor" />
      <path
        d="M 5.5 10.5 A 4.5 4.5 0 0 1 14.5 10.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <path
        d="M14.2 10.1l2.2 0.9-1.9 1.5z"
        fill="currentColor"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="0.4"
      />
    </svg>
  );
}

/**
 * Same pitch classes — circular “refresh” arrow (modal / parallel rotation).
 */
function ParallelModalCycleIcon({ dir }: { dir: 'left' | 'right' }) {
  const mirror = dir === 'left';
  return (
    <svg
      className={`h-3.5 w-3.5 shrink-0 ${mirror ? 'scale-x-[-1]' : ''}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M21 12a9 9 0 11-3.21-6.92"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21.2 3.5V9h-5.7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HoverColumnTip({
  tip,
  children,
  className = '',
}: {
  tip: string;
  children: ReactNode;
  className?: string;
}) {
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
        className={className}
        onMouseEnter={scheduleOpen}
        onMouseLeave={hide}
      >
        {children}
      </div>
      {tooltip}
    </>
  );
}

/** Three grid rows sharing column tracks: pitches + key; degrees + rotation; chord qualities. */
export default function ScaleAndDegreePicker({
  chromaticSlots = CHROMATIC_DEGREE_SLOTS,
  activeSteps,
  contextSteps,
  onCycleStep,
  onRotateMode,
  onRotateModeKeepPitches,
  onTransposeKey,
  onPickKeyFromInterval,
  onPlayChord,
  onHoverChord,
  parseError,
  tonicPitchClass = 0,
}: ScaleAndDegreePickerProps) {
  const modeRotateCount = [...activeSteps].filter((st) => st > 0).length;
  const canRotateMode = modeRotateCount >= 1 && onRotateMode;
  const canRotateKeepPitches = modeRotateCount >= 1 && onRotateModeKeepPitches;
  const canTransposeKey = Boolean(onTransposeKey);

  const chordQualities = useMemo(() => computeChordQualities(activeSteps), [activeSteps]);
  const hasChordQualities = chordQualities.size > 0;

  const columns = chromaticSlots.map(({ st, label, hint }: ChromaticDegreeSlot) => {
    const inScale = activeSteps.has(st);
    const context = contextSteps?.has(st) ?? false;
    const locked = st === 0;
    const note = PITCH_CLASS_NAMES[(tonicPitchClass + st) % 12] ?? '';
    const hintSuffix = hint ? ` · ${hint}` : '';
    const tip = locked
      ? `Root: always in scale (amber degree color). Same as root dot on the fretboard. Pitch row: click has no effect (already root)${hintSuffix}.`
      : inScale
        ? `In scale — degree color matches two-string / scale strip. Click degree → context only (slate), not in scale formula. Click pitch → set key to ${note}${hintSuffix}. ${label} = ${note}`
        : context
          ? `Context only (slate) — shown as slate reference dot, not a scale degree. Click degree → off (hidden). Click pitch → set key to ${note}${hintSuffix}. ${label} = ${note}`
          : `Off — not shown on fretboard. Click degree → add to scale (emerald). Click pitch → set key to ${note}${hintSuffix}. ${label} = ${note}`;
    const ariaLabel = locked
      ? `Root ${label}, pitch ${note}; always in scale`
      : inScale
        ? `${label} (${note}): in scale; activates context-only mode when clicked`
        : context
          ? `${label} (${note}): context only, not in scale; click to hide from fretboard`
          : `${label} (${note}): off; click to add to scale`;
    const noteAriaLabel =
      locked
        ? `Pitch ${note} (root); key already on this note`
        : `Set key to ${note}; same scale pattern, new root`;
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
    return {
      st,
      label,
      tip,
      ariaLabel,
      noteAriaLabel,
      noteRowClass,
      ariaPressed,
      btnVisual,
      note,
      locked,
    };
  });

  const keyNavBtn = (dir: -1 | 1, side: 'left' | 'right') => (
    <button
      type="button"
      disabled={!canTransposeKey}
      aria-label={
        dir < 0
          ? 'Previous key (transpose down one semitone, same mode)'
          : 'Next key (transpose up one semitone, same mode)'
      }
      title={
        dir < 0
          ? 'Previous key — transpose down a semitone; scale pattern unchanged'
          : 'Next key — transpose up a semitone; scale pattern unchanged'
      }
      onClick={() => onTransposeKey?.(dir)}
      className={`
        flex h-5 w-7 shrink-0 items-center justify-center self-center rounded-md border-0 bg-transparent p-0
        transition-colors
        focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/40 focus-visible:ring-offset-2 dark:focus-visible:ring-sky-400/35 dark:focus-visible:ring-offset-gray-950
        ${canTransposeKey
          ? 'cursor-pointer text-sky-900 hover:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-400/10'
          : 'cursor-not-allowed text-stone-400 opacity-45 dark:text-stone-600'}
      `}
    >
      <KeyTransposeChevron dir={side} />
    </button>
  );

  const modeNavBtn = (dir: -1 | 1, side: 'left' | 'right') => (
    <button
      type="button"
      disabled={!canRotateMode}
      aria-label={
        dir < 0
          ? 'Previous mode (same root pitch, new scale pattern)'
          : 'Next mode (same root pitch, new scale pattern)'
      }
      title={
        dir < 0
          ? 'Previous mode — same key center; rotate which degrees are in the scale'
          : 'Next mode — same key center; rotate which degrees are in the scale'
      }
      onClick={() => onRotateMode?.(dir)}
      className={`
        flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent p-0
        transition-colors
        focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/35 focus-visible:ring-offset-2
        ${canRotateMode
          ? 'cursor-pointer text-neutral-900 hover:bg-stone-900/5 dark:text-stone-200 dark:hover:bg-stone-100/10'
          : 'cursor-not-allowed text-stone-400 opacity-45 dark:text-stone-600'}
      `}
    >
      <FixedRootModeIcon dir={side} />
    </button>
  );

  const parallelModeNavBtn = (dir: -1 | 1, side: 'left' | 'right') => (
    <button
      type="button"
      disabled={!canRotateKeepPitches}
      aria-label={
        dir < 0
          ? 'Rotate parallel mode — same pitches (previous nominal root)'
          : 'Rotate parallel mode — same pitches (next nominal root)'
      }
      title={
        dir < 0
          ? 'Parallel rotation — same notes on the fretboard; new mode by treating another scale degree as the root'
          : 'Parallel rotation — same notes on the fretboard; new mode by treating another scale degree as the root'
      }
      onClick={() => onRotateModeKeepPitches?.(dir)}
      className={`
        flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent p-0
        transition-colors
        focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600/45 focus-visible:ring-offset-2 dark:focus-visible:ring-violet-400/40 dark:focus-visible:ring-offset-gray-950
        ${canRotateKeepPitches
          ? 'cursor-pointer text-violet-900 hover:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-400/10'
          : 'cursor-not-allowed text-stone-400 opacity-45 dark:text-stone-600'}
      `}
    >
      <ParallelModalCycleIcon dir={side} />
    </button>
  );

  /** Shared column tracks: key/parallel | spacer/mode | ×12 | mode/spacer | parallel/key */
  const gridCols =
    '[grid-template-columns:1.75rem_1.75rem_repeat(12,minmax(0,1fr))_1.75rem_1.75rem]';

  return (
    <div className="w-full min-w-0">
      <div
        className="w-full min-w-0 overflow-x-auto pb-0.5 [-webkit-overflow-scrolling:touch]"
        role="group"
        aria-label="Scale degrees and pitch classes from tonic"
      >
        <div
          className={`grid w-full min-w-0 gap-x-1 gap-y-1 ${gridCols}`}
        >
          <div className="flex items-center justify-center">{keyNavBtn(-1, 'left')}</div>
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          {columns.map((c) => (
            <HoverColumnTip
              key={`${c.st}-pitch`}
              tip={c.tip}
              className="flex min-w-0 justify-center self-center"
            >
              {onPickKeyFromInterval ? (
                <button
                  type="button"
                  aria-label={c.noteAriaLabel}
                  title="Set key — make this pitch the new root (same mode)"
                  onClick={() => onPickKeyFromInterval(c.st)}
                  className={`
                      flex h-4 w-full min-w-0 max-w-full items-center justify-center rounded px-0.5 text-center font-mono text-[10px] leading-none tabular-nums transition-colors
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/45 focus-visible:ring-offset-2 dark:focus-visible:ring-sky-400/40 dark:focus-visible:ring-offset-gray-950
                      ${c.noteRowClass}
                      hover:bg-sky-500/15 dark:hover:bg-sky-400/10
                    `}
                >
                  {c.note}
                </button>
              ) : (
                <span
                  className={`flex h-4 w-full items-center justify-center text-center font-mono text-[10px] leading-none tabular-nums ${c.noteRowClass}`}
                  aria-hidden
                >
                  {c.note}
                </span>
              )}
            </HoverColumnTip>
          ))}
          <div aria-hidden className="min-h-px min-w-[1.75rem]" />
          <div className="flex items-center justify-center">{keyNavBtn(1, 'right')}</div>

          <div className="flex items-end justify-center self-end pb-px">
            {parallelModeNavBtn(-1, 'left')}
          </div>
          <div className="flex items-end justify-center self-end pb-px">
            {modeNavBtn(-1, 'left')}
          </div>
          {columns.map((c) => (
            <HoverColumnTip
              key={`${c.st}-deg`}
              tip={c.tip}
              className="flex min-w-0 flex-col items-stretch self-end"
            >
              <button
                type="button"
                disabled={c.locked}
                aria-pressed={c.ariaPressed}
                aria-label={c.ariaLabel}
                onClick={() => onCycleStep?.(c.st)}
                className={`
                    w-full min-w-0 rounded-lg border px-0.5 py-2 text-center font-mono text-xs font-bold leading-none
                    transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 focus-visible:ring-offset-2 dark:focus-visible:ring-emerald-400/45 dark:focus-visible:ring-offset-gray-950
                    ${c.locked ? 'cursor-default' : 'cursor-pointer'}
                    ${c.btnVisual}
                  `}
              >
                {c.label}
              </button>
            </HoverColumnTip>
          ))}
          <div className="flex items-end justify-center self-end pb-px">
            {modeNavBtn(1, 'right')}
          </div>
          <div className="flex items-end justify-center self-end pb-px">
            {parallelModeNavBtn(1, 'right')}
          </div>

          {/* Row 3 — chord quality (only rendered when any degree forms a triad) */}
          {hasChordQualities && (
            <>
              <div aria-hidden className="min-h-px min-w-[1.75rem]" />
              <div aria-hidden className="min-h-px min-w-[1.75rem]" />
              {columns.map((c) => {
                const quality = chordQualities.get(c.st);
                const inScale = activeSteps.has(c.st);
                if (!quality || !inScale) {
                  return (
                    <div
                      key={`${c.st}-chord`}
                      aria-hidden
                      className="min-h-[1.25rem]"
                    />
                  );
                }
                return (
                  <div
                    key={`${c.st}-chord`}
                    className="flex min-w-0 justify-center"
                  >
                    <button
                      type="button"
                      onClick={() => onPlayChord?.(c.st)}
                      onMouseEnter={() => onHoverChord?.(c.st)}
                      onMouseLeave={() => onHoverChord?.(null)}
                      aria-label={`Play ${quality.romanNumeral} chord arpeggio`}
                      title={`${quality.romanNumeral} — click to arpeggiate`}
                      className={`
                        flex h-4 w-full min-w-0 items-center justify-center rounded px-0.5
                        text-center font-mono text-[10px] leading-none tabular-nums
                        transition-colors focus:outline-none
                        focus-visible:ring-2 focus-visible:ring-amber-600/45 focus-visible:ring-offset-2
                        dark:focus-visible:ring-amber-400/40 dark:focus-visible:ring-offset-gray-950
                        ${c.noteRowClass}
                        ${onPlayChord ? 'cursor-pointer hover:bg-amber-500/15 dark:hover:bg-amber-400/10' : 'cursor-default'}
                      `}
                    >
                      {quality.romanNumeral}
                    </button>
                  </div>
                );
              })}
              <div aria-hidden className="min-h-px min-w-[1.75rem]" />
              <div aria-hidden className="min-h-px min-w-[1.75rem]" />
            </>
          )}
        </div>
      </div>

      {parseError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{parseError}</p>}
    </div>
  );
}
