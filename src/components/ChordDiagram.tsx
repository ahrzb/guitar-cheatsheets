import { useState } from 'react';
import type { ChordDiagramChord, HoverMode } from '../types/chordDiagram';
import { CHORD_DIAGRAM_LABEL_COLORS } from '../utils/musicDegrees';
import { STR_OFFSET_SEMITONES_FROM_A } from '../utils/standardGuitarTuning';
import { chromaticDegreeLabelFromTonicPc } from '../utils/chromaticDegreeLabels';
import { semitonesForChordDegreeLabel } from '../utils/triadDiatonic';
// ChordDiagram — horizontal chord chart styled to match TwoStringFretboard
// Strings as rows (high e → low E), frets as columns.
//
// chord shape:
//   name          : string
//   frets         : array of 6, low E → high e; 'x'=muted, 0=open, N=fret number
//   baseFret      : number (default 1 — shows nut on left)
//   numFrets      : fret columns to show (auto-computed from frets if omitted)
//   labels           : chord-relative degree per string (RHS + hover geometry)
//   scaleDotLabels   : optional — scale degree text on each string for dots
//   scaleDotInScale  : optional parallel flags — false = chromatic (non-diatonic), gray dot
//   displayStrings: which string indices to show, e.g. [1,2,3] for A·D·G
//   relativeFrets : if true, show fret labels as 0,1,2,3… instead of absolute
//   centered      : if true, anchor on A string (idx 1) at col 0; left = negative, right = positive

const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const ALL_STRINGS_TOP_DOWN = [5, 4, 3, 2, 1, 0]; // high e → low E

/** Chord shape from Triads pages (frets, labels, displayStrings, …). */
type ChordDiagramProps = {
  chord: ChordDiagramChord;
  /** When set, empty frets show scale-degree hover hints (key context). */
  hoverMode?: HoverMode | null;
  /** Index into hoverMode for the note on the A string (lowest string in diagram). */
  hoverBassDegreeIdx?: number | null;
  /** String indices 0..5 whose note is currently sounded (playback highlight). */
  playbackHighlightStringIndices?: readonly number[] | null;
};

export default function ChordDiagram({
  chord,
  hoverMode,
  hoverBassDegreeIdx = null,
  playbackHighlightStringIndices = null,
}: ChordDiagramProps) {
  const {
    name,
    frets,
    baseFret = 1,
    numFrets: numFretsProp,
    labels = [],
    scaleDotLabels = null,
    scaleDotInScale = null,
    displayStrings,
    relativeFrets = false,
    centered = false,
  } = chord;

  const chordLabels = labels;

  const frettedPositions = frets.filter(
    (f): f is number => typeof f === 'number' && f > 0,
  );
  const maxFret = frettedPositions.length > 0 ? Math.max(...frettedPositions) : baseFret + 3;
  const minFret = frettedPositions.length > 0 ? Math.min(...frettedPositions) : baseFret;

  const displayOrder = displayStrings
    ? ALL_STRINGS_TOP_DOWN.filter(i => displayStrings.includes(i))
    : ALL_STRINGS_TOP_DOWN;

  // --- Compute column layout ---
  let numCols, colFret, colLabel, showNut;

  if (centered) {
    // Anchor: A string (index 1). Its fret = col 0. Left of it = negative, right = positive.
    const anchorFret = typeof frets[1] === 'number' && frets[1] > 0 ? frets[1] : 1;
    const relCols = frettedPositions.map((f) => f - anchorFret);
    const minRelCol = frettedPositions.length > 0 ? Math.min(...relCols, 0) : -3;
    const maxRelCol = frettedPositions.length > 0 ? Math.max(...relCols, 0) : 0;
    numCols = numFretsProp ?? Math.max(4, maxRelCol - minRelCol + 1);
    // Pad on the left (toward nut) when numCols > natural range
    const startRelCol = Math.min(minRelCol, maxRelCol - numCols + 1);
    colFret = (i: number) => anchorFret + startRelCol + i;
    colLabel = (i: number) => {
      const r = startRelCol + i;
      if (r === 0) return '0';
      return r > 0 ? `+${r}` : `${r}`;
    };
    showNut = false;
  } else {
    // Original relative / absolute mode
    const effectiveBase = relativeFrets ? maxFret : baseFret;
    numCols = numFretsProp ?? Math.max(4, relativeFrets
      ? maxFret - minFret + 1
      : maxFret - baseFret + 1);
    colFret = (i: number) => (relativeFrets ? effectiveBase - i : effectiveBase + i);
    colLabel = (i: number) => (relativeFrets ? `${i}` : `${baseFret + i}`);
    showNut  = !relativeFrets && baseFret === 1;
  }

  // Scale cell width down for wide diagrams so they fit a 3-column grid
  const cellW = numCols >= 5 ? 'w-8' : 'w-10';

  const [hoverCell, setHoverCell] = useState<{
    strIdx: number;
    fretNum: number;
  } | null>(null);

  function getHoverPreview(
    strIdx: number,
    fretNum: number,
  ): { label: string; inScale: boolean } | null {
    if (!hoverMode) return null;
    const aLabel = labels[1];
    const aFret = frets[1];
    const aSt = semitonesForChordDegreeLabel(aLabel);
    if (aSt === undefined || typeof aFret !== 'number' || aFret < 0) return null;
    if (frets[strIdx] === 'x') return null;

    const strOff = STR_OFFSET_SEMITONES_FROM_A[strIdx];
    if (strOff === undefined) return null;

    let notePc: number;
    if (
      hoverBassDegreeIdx != null &&
      hoverMode.intervals[hoverBassDegreeIdx] !== undefined
    ) {
      const aPcInKey = hoverMode.intervals[hoverBassDegreeIdx]!;
      notePc = (aPcInKey + (fretNum - aFret) + strOff + 120) % 12;
    } else {
      const intervalFromChordRoot = fretNum - aFret + aSt + strOff;
      notePc = ((intervalFromChordRoot % 12) + 12) % 12;
    }

    const degIdx = hoverMode.intervals.indexOf(notePc);
    if (degIdx !== -1) {
      const d = hoverMode.degrees[degIdx];
      if (d === undefined) return null;
      return { label: d, inScale: true };
    }
    return {
      label: chromaticDegreeLabelFromTonicPc(notePc),
      inScale: false,
    };
  }

  function dotClassForLabel(lbl: string, diatonic: boolean): string {
    if (!diatonic) return 'bg-gray-500 text-white dark:bg-gray-600';
    return CHORD_DIAGRAM_LABEL_COLORS[lbl] ?? 'bg-gray-500 text-white';
  }

  const playbackRing =
    'ring-2 ring-amber-500 ring-offset-2 ring-offset-amber-50 z-20 dark:ring-amber-400 dark:ring-offset-gray-950';

  return (
    <div className="flex w-max max-w-full min-w-0 flex-col select-none">
      {/* Chord name */}
      <div
        className="mb-2 truncate text-sm font-semibold text-gray-700 dark:text-gray-200"
        title={name}
      >
        {name}
      </div>

      <div className="inline-flex w-max max-w-full min-w-0 flex-col rounded border border-gray-400 dark:border-gray-600">
        <div className="flex bg-amber-50 dark:bg-gray-950/90">
          {/* String label column */}
          <div className="flex shrink-0 flex-col border-r border-gray-500 dark:border-gray-600 dark:bg-gray-950/50">
            {displayOrder.map((strIdx) => {
              const f = frets[strIdx];
              const isMuted = f === 'x';
              const isOpen  = f === 0;
              const openPlayback =
                Boolean(isOpen && playbackHighlightStringIndices?.includes(strIdx));
              return (
                <div
                  key={strIdx}
                  className={`relative w-8 h-10 flex items-center justify-center gap-0.5 ${
                    openPlayback ? `rounded-md ${playbackRing}` : ''
                  }`}
                >
                  <span className="w-3 text-right font-mono text-[10px] text-gray-500 dark:text-gray-400">
                    {isMuted ? '×' : isOpen ? 'o' : ''}
                  </span>
                  <span className="w-3 text-center font-mono text-[10px] text-gray-500 dark:text-gray-400">
                    {STRING_NAMES[strIdx]}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Nut */}
          <div
            className={`self-stretch ${
              showNut
                ? 'w-[4px] bg-gray-700 dark:bg-stone-500'
                : 'w-[2px] bg-gray-500 dark:bg-stone-600'
            }`}
          />

          {/* Fret columns */}
          {Array.from({ length: numCols }).map((_, fretIdx) => {
            const fretNum = colFret(fretIdx);
            return (
              <div key={fretIdx} className="flex items-stretch">
                <div className="flex flex-col">
                  {displayOrder.map((strIdx) => {
                    const f = frets[strIdx];
                    const scaleOnDot = scaleDotLabels?.[strIdx] ?? null;
                    const dotInScaleFlag = scaleDotInScale?.[strIdx];
                    const hasDot = typeof f === 'number' && f > 0 && f === fretNum;
                    const dotHasScaleText =
                      hasDot && scaleOnDot != null && String(scaleOnDot).length > 0;
                    const isDiatonicForDot =
                      dotHasScaleText &&
                      (scaleDotInScale == null || dotInScaleFlag === true);
                    const dotFillClass = hasDot
                      ? dotHasScaleText && isDiatonicForDot
                        ? dotClassForLabel(String(scaleOnDot), true)
                        : 'bg-gray-500 text-white dark:bg-gray-600'
                      : '';
                    const dotText = dotHasScaleText ? String(scaleOnDot) : '';

                    const isHovered = hoverCell?.strIdx === strIdx && hoverCell?.fretNum === fretNum;
                    const hoverPreview = (!hasDot && isHovered) ? getHoverPreview(strIdx, fretNum) : null;
                    const playbackHere =
                      hasDot && playbackHighlightStringIndices?.includes(strIdx);

                    return (
                      <div
                        key={strIdx}
                        className={`relative ${cellW} h-10 flex items-center justify-center`}
                        onMouseEnter={() => setHoverCell({ strIdx, fretNum })}
                        onMouseLeave={() => setHoverCell(null)}
                      >
                        {/* Horizontal string line */}
                        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-gray-400 dark:bg-stone-600" />
                        {/* Finger dot */}
                        {hasDot && (
                          <span
                            className={`relative z-10 flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ${dotFillClass} ${
                              playbackHere ? playbackRing : ''
                            }`}
                          >
                            {dotText}
                          </span>
                        )}
                        {/* Hover hint — scale degree; gray if not in mode */}
                        {hoverPreview && (
                          <span
                            className={`relative z-10 flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ring-1 ring-inset ring-white/50 ${
                              hoverPreview.inScale
                                ? `opacity-45 ${dotClassForLabel(hoverPreview.label, true)}`
                                : 'bg-gray-500 text-gray-100 opacity-50 dark:bg-gray-600'
                            }`}
                          >
                            {hoverPreview.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* Fret wire */}
                <div className="w-[2px] self-stretch bg-gray-500 dark:bg-stone-600" />
              </div>
            );
          })}

          {/* Chord-relative degrees (1, b3, 5, …) */}
          <div className="flex shrink-0 flex-col border-l border-gray-300 bg-amber-50 dark:border-stone-600 dark:bg-gray-900/70">
            {displayOrder.map((strIdx) => {
              const chLabel = chordLabels[strIdx] ?? null;
              const colorClass = chLabel
                ? (CHORD_DIAGRAM_LABEL_COLORS[chLabel] ??
                    'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-200')
                : '';
              return (
                <div key={strIdx} className="w-8 h-10 flex items-center justify-center">
                  {chLabel && (
                    <span className={`text-[10px] font-bold font-mono px-1 rounded ${colorClass}`}>
                      {chLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Fret number row */}
        <div className="flex border-t border-gray-300 bg-amber-100 dark:border-stone-600 dark:bg-stone-900/95">
          <div className="w-8 shrink-0" />
          <div className={showNut ? 'w-[4px]' : 'w-[2px]'} />
          {Array.from({ length: numCols }).map((_, i) => (
            <div key={i} className="flex items-center">
              <div
                className={`${cellW} py-1 text-center font-mono text-[10px] text-gray-500 dark:text-gray-400`}
              >
                {colLabel(i)}
              </div>
              <div className="w-[2px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
