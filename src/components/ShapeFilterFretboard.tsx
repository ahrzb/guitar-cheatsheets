import { useMemo, useState } from 'react';
import { shapeGridAnchorCol, shapeGridWidth } from '../utils/shapeFilterADG';

// Match ChordDiagram: rows = high string → low string
const ALL_STRINGS_TOP_DOWN = [5, 4, 3, 2, 1, 0];
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const ADG_STRINGS = [1, 2, 3];

// Same palette as ChordDiagram / TwoStringFretboard
const DEGREE_COLORS = {
  '1': 'bg-amber-500   text-white',
  'b2': 'bg-pink-500    text-white',
  '2': 'bg-teal-500    text-white',
  '#2': 'bg-green-600   text-white',
  'b3': 'bg-green-600   text-white',
  '3': 'bg-emerald-400 text-white',
  '4': 'bg-orange-500  text-white',
  'b5': 'bg-red-500     text-white',
  '#4': 'bg-violet-500  text-white',
  '#5': 'bg-indigo-400  text-white',
  '5': 'bg-blue-500    text-white',
  'b6': 'bg-indigo-400  text-white',
  '6': 'bg-cyan-500    text-white',
  'b7': 'bg-purple-500  text-white',
  '7': 'bg-rose-600    text-white',
  'A': 'bg-amber-500   text-white',
  'B': 'bg-teal-500    text-white',
  'C': 'bg-green-600   text-white',
  'D': 'bg-orange-500  text-white',
  'E': 'bg-blue-500    text-white',
  'F': 'bg-indigo-400  text-white',
  'G': 'bg-purple-500  text-white',
};

// Semitones above A string (index 1) at the same fret — same as ChordDiagram
const STR_OFFSET_FROM_A = [-5, 0, 5, 10, 14, 19];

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
  '6',
  'b7',
  '7',
];

type ScaleMode = { intervals: number[]; degrees: string[] };
export type ShapeFilterCols = [number, number | null, number | null];

type ShapeFilterFretboardProps = {
  maxSpread: number;
  selectedCols: ShapeFilterCols;
  onChange: (cols: ShapeFilterCols) => void;
  scaleMode?: ScaleMode | null;
  scalePreviewDegreeOnA?: number | null;
};

const DEGREE_BG = DEGREE_COLORS as Record<string, string>;

function chromaticLabelFromTonic(pc: number): string {
  return CHROMATIC_DEGREE_FROM_TONIC[((pc % 12) + 12) % 12] ?? '1';
}

/**
 * Pitch class at string strIdx and grid column col, given scale degree `degOnA` on A at anchor.
 */
function scaleLabelAtCell(
  mode: ScaleMode,
  degOnA: number,
  strIdx: number,
  col: number,
  anchorCol: number,
): { label: string; inScale: boolean } {
  const aPc = mode.intervals[degOnA];
  if (aPc === undefined) return { label: '?', inScale: false };
  const strOff = STR_OFFSET_FROM_A[strIdx];
  if (strOff === undefined) return { label: '?', inScale: false };
  const delta = col - anchorCol;
  const pc = (aPc + strOff + delta + 120) % 12;
  const ix = mode.intervals.indexOf(pc);
  if (ix !== -1) {
    const deg = mode.degrees[ix];
    if (deg === undefined) return { label: chromaticLabelFromTonic(pc), inScale: false };
    return { label: deg, inScale: true };
  }
  return { label: chromaticLabelFromTonic(pc), inScale: false };
}

/** When no mode is selected: bass at anchor = movable 1; degrees are intervals from that pitch. */
function movableBassLabelAtCell(strIdx: number, col: number, anchorCol: number) {
  const strOff = STR_OFFSET_FROM_A[strIdx];
  if (strOff === undefined) return { label: '?', inScale: true };
  const delta = col - anchorCol;
  const pc = (strOff + delta + 120) % 12;
  return { label: chromaticLabelFromTonic(pc), inScale: true };
}

const displayOrder = ALL_STRINGS_TOP_DOWN.filter((i) => ADG_STRINGS.includes(i));
// [3, 2, 1] = G, D, A (top → bottom)

function slotForString(strIdx: number): 0 | 1 | 2 {
  if (strIdx === 1) return 0;
  if (strIdx === 2) return 1;
  if (strIdx === 3) return 2;
  return 0;
}

/**
 * Interactive 3-string grid aligned with ChordDiagram layout (centered A·D·G).
 * @param {null | { intervals: number[], degrees: string[] }} scaleMode — when set, RHS shows scale degrees like ChordDiagram
 * @param {number | null} scalePreviewDegreeOnA — index into mode degrees for A at anchor; null uses 1st degree on A
 */
export default function ShapeFilterFretboard({
  maxSpread,
  selectedCols,
  onChange,
  scaleMode = null,
  scalePreviewDegreeOnA = null,
}: ShapeFilterFretboardProps) {
  const numCols = shapeGridWidth(maxSpread);
  const anchorCol = shapeGridAnchorCol(maxSpread);
  const cols = useMemo((): ShapeFilterCols => {
    return selectedCols[0] !== anchorCol
      ? [anchorCol, selectedCols[1] ?? null, selectedCols[2] ?? null]
      : [
          selectedCols[0],
          selectedCols[1] ?? null,
          selectedCols[2] ?? null,
        ];
  }, [selectedCols, anchorCol]);

  const degOnA = scalePreviewDegreeOnA != null ? scalePreviewDegreeOnA : 0;
  const [hoverCell, setHoverCell] = useState<{
    strIdx: number;
    colIdx: number;
  } | null>(null);

  const rhsByStrIdx = useMemo((): Record<number, { label: string; inScale: boolean } | null> => {
    const out: Record<number, { label: string; inScale: boolean } | null> = {};
    for (const strIdx of displayOrder) {
      if (strIdx === 1) {
        out[strIdx] = scaleMode
          ? scaleLabelAtCell(scaleMode, degOnA, strIdx, anchorCol, anchorCol)
          : movableBassLabelAtCell(strIdx, anchorCol, anchorCol);
        continue;
      }
      const col = strIdx === 2 ? cols[1] : cols[2];
      if (col == null) {
        out[strIdx] = null;
        continue;
      }
      out[strIdx] = scaleMode
        ? scaleLabelAtCell(scaleMode, degOnA, strIdx, col, anchorCol)
        : movableBassLabelAtCell(strIdx, col, anchorCol);
    }
    return out;
  }, [scaleMode, degOnA, cols, anchorCol]);

  const cellW = numCols >= 5 ? 'w-8' : 'w-10';

  function relLabel(colIdx: number) {
    const r = colIdx - anchorCol;
    if (r === 0) return '0';
    return r > 0 ? `+${r}` : `${r}`;
  }

  function toggleAtString(strIdx: number, colIdx: number) {
    if (strIdx === 1) return;
    const slot = slotForString(strIdx);
    const next: ShapeFilterCols = [anchorCol, cols[1], cols[2]];
    if (slot === 1) {
      if (next[1] === colIdx) next[1] = null;
      else next[1] = colIdx;
    } else if (slot === 2) {
      if (next[2] === colIdx) next[2] = null;
      else next[2] = colIdx;
    }
    onChange(next);
  }

  const filterOn = cols[1] != null || cols[2] != null;

  function labelAt(strIdx: number, col: number) {
    return scaleMode
      ? scaleLabelAtCell(scaleMode, degOnA, strIdx, col, anchorCol)
      : movableBassLabelAtCell(strIdx, col, anchorCol);
  }

  function dotFillClass(entry: { label: string; inScale: boolean }) {
    return entry.inScale
      ? DEGREE_BG[entry.label] ?? 'bg-gray-500 text-white dark:bg-gray-600'
      : 'bg-gray-500 text-white dark:bg-gray-600';
  }

  return (
    <div className="min-w-0 rounded-md border border-gray-300 bg-amber-50/40 px-3 py-2 dark:border-gray-600 dark:bg-amber-950/30">
      {filterOn && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => onChange([anchorCol, null, null] as ShapeFilterCols)}
            className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Clear D / G
          </button>
        </div>
      )}

      <div className="inline-flex w-max max-w-full min-w-0 flex-col select-none overflow-x-auto rounded border border-gray-400 bg-white">
        <div className="flex bg-amber-50">
          {/* String names — same column as ChordDiagram */}
          <div className="flex shrink-0 flex-col border-r border-gray-500 dark:border-gray-600">
            {displayOrder.map((strIdx) => (
              <div key={strIdx} className="flex h-10 w-8 items-center justify-center gap-0.5">
                <span className="w-3 text-right text-[10px] font-mono text-gray-400" aria-hidden />
                <span className="w-3 text-center font-mono text-[10px] text-gray-400 dark:text-gray-500">
                  {STRING_NAMES[strIdx]}
                </span>
              </div>
            ))}
          </div>

          {/* Centered diagrams: thin divider (no nut), matches ChordDiagram */}
          <div className="w-[2px] shrink-0 self-stretch bg-gray-500 dark:bg-gray-600" />

          {Array.from({ length: numCols }, (_, colIdx) => (
            <div key={colIdx} className="flex items-stretch">
              <div className="flex flex-col">
                {displayOrder.map((strIdx) => {
                  const slot = slotForString(strIdx);
                  const isA = strIdx === 1;
                  const isAnchor = isA && colIdx === anchorCol;
                  const selected = !isA && cols[slot] === colIdx;
                  const anchorLbl = isAnchor ? labelAt(1, anchorCol) : null;
                  const selectedLbl = selected ? labelAt(strIdx, colIdx) : null;
                  const hoverPreview =
                    !isA &&
                    !selected &&
                    hoverCell?.strIdx === strIdx &&
                    hoverCell?.colIdx === colIdx
                      ? labelAt(strIdx, colIdx)
                      : null;

                  return (
                    <div
                      key={strIdx}
                      className={`relative flex h-10 items-center justify-center ${cellW}`}
                      onMouseEnter={() => {
                        if (!isA) setHoverCell({ strIdx, colIdx });
                      }}
                      onMouseLeave={() => {
                        if (!isA) setHoverCell(null);
                      }}
                    >
                      <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-gray-400 dark:bg-gray-600" />
                      {isA && !isAnchor && (
                        <div className="relative z-0 h-full w-full bg-amber-50/70 dark:bg-gray-900/70" aria-hidden />
                      )}
                      {isAnchor && anchorLbl && (
                        <span
                          className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${dotFillClass(anchorLbl)}`}
                          title="Lowest note (A string) — always on"
                        >
                          {anchorLbl.label}
                        </span>
                      )}
                      {!isA && (
                        <button
                          type="button"
                          onClick={() => toggleAtString(strIdx, colIdx)}
                          className="relative z-10 flex h-full w-full items-center justify-center transition-colors hover:bg-gray-200/50 dark:hover:bg-gray-800/60"
                          aria-pressed={selected}
                          aria-label={`${STRING_NAMES[strIdx]} string, relative column ${relLabel(colIdx)}`}
                        >
                          {selected && selectedLbl && (
                            <span
                              className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${dotFillClass(selectedLbl)}`}
                            >
                              {selectedLbl.label}
                            </span>
                          )}
                          {hoverPreview && (
                            <span
                              className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset ring-white/50 ${
                                hoverPreview.inScale
                                  ? `opacity-45 ${DEGREE_BG[hoverPreview.label] ?? 'bg-gray-400 text-white'}`
                                  : 'bg-gray-500 text-gray-100 opacity-50 dark:bg-gray-600'
                              }`}
                            >
                              {hoverPreview.label}
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="w-[2px] shrink-0 self-stretch bg-gray-500 dark:bg-gray-600" />
            </div>
          ))}

          {/* Scale / degree labels — same strip as ChordDiagram RHS */}
          <div className="flex shrink-0 flex-col border-l border-gray-300 bg-amber-50 dark:border-gray-600 dark:bg-gray-900/80">
            {displayOrder.map((strIdx) => {
              const entry = rhsByStrIdx?.[strIdx];
              if (!entry) {
                return <div key={strIdx} className="flex h-10 w-8 items-center justify-center" />;
              }
              const colorClass = entry.inScale
                ? DEGREE_BG[entry.label] ?? 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-200'
                : 'bg-gray-500 text-gray-100 dark:bg-gray-600';
              return (
                <div key={strIdx} className="flex h-10 w-8 items-center justify-center">
                  <span
                    className={`rounded px-1 font-mono text-[10px] font-bold ${colorClass}`}
                    title={
                      entry.inScale
                        ? scaleMode
                          ? 'In key'
                          : 'Interval above bass (movable 1)'
                        : 'Chromatic vs. selected mode'
                    }
                  >
                    {entry.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fret offset row — below grid like ChordDiagram */}
        <div className="flex border-t border-gray-300 bg-amber-100 dark:border-gray-600 dark:bg-gray-800/90">
          <div className="h-8 w-8 shrink-0" />
          <div className="w-[2px] shrink-0" />
          {Array.from({ length: numCols }, (_, i) => (
            <div key={i} className="flex items-center">
              <div className={`${cellW} py-1 text-center font-mono text-[10px] text-gray-400 dark:text-gray-500`}>
                {relLabel(i)}
              </div>
              <div className="w-[2px] shrink-0" />
            </div>
          ))}
          <div className="w-8 shrink-0" />
        </div>
      </div>
    </div>
  );
}
