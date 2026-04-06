import { useState } from 'react';
import type { ChordDiagramChord, HoverMode } from '../types/chordDiagram';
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

// Same degree colors as TwoStringFretboard
const DEGREE_COLORS = {
  '1':  'bg-amber-500   text-white',
  'b2': 'bg-pink-500    text-white',
  '2':  'bg-teal-500    text-white',
  '#2': 'bg-green-600   text-white',
  'b3': 'bg-green-600   text-white',
  '3':  'bg-emerald-400 text-white',
  '4':  'bg-orange-500  text-white',
  'b5': 'bg-red-500     text-white',
  '#4': 'bg-violet-500  text-white',
  '#5': 'bg-indigo-400  text-white',
  '5':  'bg-blue-500    text-white',
  'b6': 'bg-indigo-400  text-white',
  '6':  'bg-cyan-500    text-white',
  'b7': 'bg-purple-500  text-white',
  '7':  'bg-rose-600    text-white',
  // Note names (A minor: A=1 B=2 C=b3 D=4 E=5 F=b6 G=b7)
  'A':  'bg-amber-500   text-white',
  'B':  'bg-teal-500    text-white',
  'C':  'bg-green-600   text-white',
  'D':  'bg-orange-500  text-white',
  'E':  'bg-blue-500    text-white',
  'F':  'bg-indigo-400  text-white',
  'G':  'bg-purple-500  text-white',
};

const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const ALL_STRINGS_TOP_DOWN = [5, 4, 3, 2, 1, 0]; // high e → low E

// Semitones above A string (index 1) for each string index
const STR_OFFSET_FROM_A = [-5, 0, 5, 10, 14, 19];

const LABEL_ST = {
  '1':0, 'b2':1, '2':2, '#2':3, 'b3':3, '3':4, '4':5,
  'b5':6, '5':7, '#5':8, 'b6':8, '6':9, 'b7':10, '7':11,
};

const CHROMATIC_DEGREE_FROM_TONIC = [
  '1',
  'b2',
  '2',
  'b3',
  '3',
  '4',
  'b5',
  '5',
  'b6',
  'b7',
  '7',
] as const;

type LabelKey = keyof typeof LABEL_ST;
type DegreeColorKey = keyof typeof DEGREE_COLORS;

function semitonesForLabel(lbl: string | null | undefined): number | undefined {
  if (lbl == null || !(lbl in LABEL_ST)) return undefined;
  return LABEL_ST[lbl as LabelKey];
}

/** Chord shape from Triads pages (frets, labels, displayStrings, …). */
type ChordDiagramProps = {
  chord: ChordDiagramChord;
  /** When set, empty frets show scale-degree hover hints (key context). */
  hoverMode?: HoverMode | null;
  /** Index into hoverMode for the note on the A string (lowest string in diagram). */
  hoverBassDegreeIdx?: number | null;
};

export default function ChordDiagram({
  chord,
  hoverMode,
  hoverBassDegreeIdx = null,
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
    const aSt = semitonesForLabel(aLabel);
    if (aSt === undefined || typeof aFret !== 'number' || aFret < 0) return null;
    if (frets[strIdx] === 'x') return null;

    const strOff = STR_OFFSET_FROM_A[strIdx];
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
      label: CHROMATIC_DEGREE_FROM_TONIC[notePc] ?? '1',
      inScale: false,
    };
  }

  function dotClassForLabel(lbl: string, diatonic: boolean): string {
    if (!diatonic) return 'bg-gray-500 text-white dark:bg-gray-600';
    return DEGREE_COLORS[lbl as DegreeColorKey] ?? 'bg-gray-500 text-white';
  }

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
              return (
                <div key={strIdx} className="w-8 h-10 flex items-center justify-center gap-0.5">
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
                          <span className={`relative z-10 flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ${dotFillClass}`}>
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
                ? (DEGREE_COLORS[chLabel as DegreeColorKey] ??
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
