/**
 * HorizontalChordView — composable chord diagram for any number of strings.
 *
 * Context inference (in priority order):
 *   scale prop set                     → scale-degree context
 *   chordQuality prop set (+ tonic)    → chord-degree context
 *   neither                            → no tonal context
 *
 * Label mode toggle (available modes depend on context):
 *   pitch       — note names (always available)
 *   interval    — intervals from root/bass (always available)
 *   scaleDegree — scale degrees (available when scale is set)
 *   chordDegree — chord degrees (available when chordQuality is set)
 */

import { useState, type ReactNode } from 'react';
import { PITCH_CLASS_HEX } from '../../utils/musicDegrees';
import { midiToScientificNote } from '../../utils/noteLabel';
import type { ColorBy } from '../../types/colorMode';
import { useGuitarAudio } from '../../audio/useGuitarAudio';

import { SEMITONE_TO_INTERVAL } from './musicData';
import { FALLBACK_FILL, INTERVAL_DEGREE, degreeToFill, type IntervalTable } from './helpers';
import { buildChordRows, type RowData, type DotData } from './buildChordRows';
import { WarpHalfArrow } from './WarpHalfArrow';
import { useChordPlayback } from './useChordPlayback';

export { Note, String, type NoteProps, type StringProps } from './descriptors';
export type { HorizontalChordViewProps };

// ─── Label modes ──────────────────────────────────────────────────────────────

type LabelMode = 'scale' | 'chord' | 'pitch' | 'pitchOct' | 'interval';

const MODE_LABEL: Record<LabelMode, string> = {
  scale:    'scale',
  chord:    'chord',
  pitch:    'pitch',
  pitchOct: 'pitch+oct',
  interval: 'interval',
};

// ─── Layout constants ─────────────────────────────────────────────────────────

const LABEL_W = 36;
const NUT_W   = 5;
const FRET_W  = 40;

const DOT_CLS =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold leading-none text-white';

// ─── HorizontalChordView ─────────────────────────────────────────────────────

type HorizontalChordViewProps = {
  tonic?:        string;
  scale?:        string;
  chordQuality?: string;
  /**
   * How explicit `Note fret={n}` values are interpreted. Defaults to `'relative'`.
   *
   *   'relative' — `fret` is an offset from `fretRef` (defaults to `lowestFret`).
   *     fret=0  → fretRef, fret=1 → fretRef+1, fret=-2 → fretRef-2.
   *     Use for movable shapes; the numbers stay the same regardless of neck position.
   *
   *   'absolute' — `fret` is the actual neck fret (0 = nut/open).
   *     Use for open-position diagrams where specific fret numbers matter.
   *
   * When `note` or `scaleDegree` is already given on a `Note`, the `fret` prop is
   * optional — the nearest occurrence at or above `lowestFret` is inferred automatically.
   */
  frets?:        'absolute' | 'relative';
  /**
   * The absolute neck fret to label "0" in the footer (and origin for relative `Note fret=`).
   * Defaults to `lowestFret`.
   *
   * Example: `lowestFret={0} fretRef={2}` with an Am shape makes A (at absolute fret 2 on
   * the G string) sit at column 0, and notes below it (E at fret 0, C at fret 1) are labeled
   * -2 and -1 respectively.
   */
  fretRef?:      number;
  /**
   * What note attribute drives dot/cell color coding.
   * Defaults to `'scale'` when a scale is set, `'chord'` when only chordQuality is set, `'pitch'` otherwise.
   */
  color?:        ColorBy;
  /** Enable playback. 'arpeggio' = bass→treble one at a time; 'chord' = all at once. */
  play?:         'arpeggio' | 'chord';
  /** Override open-string MIDI values. Defaults to standard guitar tuning. */
  openStringMidis?: Record<string, number>;
  /** Show warp indicators between string pairs whose interval deviates from P4. Defaults to false. */
  showWarps?: boolean;
  /**
   * First absolute neck fret to display. When omitted and `frets='relative'` with `fretRef`
   * set, the window is auto-centered: start = `fretRef − ⌊(numFrets−1)/2⌋`.
   * Falls back to 0 otherwise.
   */
  lowestFret?:   number;
  numFrets?:     number;
  children:      ReactNode;
};

export function HorizontalChordView({
  tonic,
  scale,
  chordQuality,
  frets           = 'relative',
  fretRef,
  color,
  play,
  openStringMidis,
  showWarps       = false,
  lowestFret,
  numFrets        = 5,
  children,
}: HorizontalChordViewProps) {
  const { ready: guitarReady } = useGuitarAudio();

  const { tonicPc, scaleData, chordData, windowStart, refFret, midiMap, rows, rowWarps } =
    buildChordRows({ tonic, scale, chordQuality, frets, fretRef, lowestFret, numFrets, openStringMidis, showWarps, children });

  // Available label modes — pitch & interval always present; degree modes when context is provided.
  const availableModes: LabelMode[] = ['pitch', 'pitchOct', 'interval'];
  if (chordData) availableModes.unshift('chord');
  if (scaleData) availableModes.unshift('scale');

  const defaultMode: LabelMode = scaleData ? 'scale' : chordData ? 'chord' : 'pitch';
  const defaultColorMode: ColorBy = scaleData ? 'scale' : chordData ? 'chord' : 'pitch';

  const [labelMode, setLabelMode] = useState<LabelMode>(defaultMode);
  const [colorMode, setColorMode] = useState<ColorBy>(color ?? defaultColorMode);

  const { canPlay, handlePlay, playingRows } = useChordPlayback({ play, rows, midiMap, guitarReady });

  // ── Interval labels (always computed; root = tonic if known, else bass) ───

  let rootPc: number | null = tonicPc;
  if (rootPc === null) {
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i]!.notePc !== null) { rootPc = rows[i]!.notePc; break; }
    }
  }

  const intervalLabel = (notePc: number | null): string | null => {
    if (notePc === null || rootPc === null) return null;
    const st = ((notePc - rootPc) % 12 + 12) % 12;
    return SEMITONE_TO_INTERVAL[st] ?? `${st}st`;
  };

  const intervalFill = (notePc: number | null): string => {
    if (notePc === null || rootPc === null) return FALLBACK_FILL;
    const st = ((notePc - rootPc) % 12 + 12) % 12;
    return degreeToFill(INTERVAL_DEGREE[st] ?? null);
  };

  // ── Per-note label & fill for the current label mode ─────────────────────

  function getDotLabel(dot: DotData): string {
    if (dot.explicitLabel) return dot.explicitLabel;
    switch (labelMode) {
      case 'scale':    return dot.scaleDeg ?? dot.noteName;
      case 'chord':    return dot.chordDeg ?? dot.noteName;
      case 'pitch':    return dot.noteName;
      case 'pitchOct': return dot.midi !== null ? midiToScientificNote(dot.midi) : dot.noteName;
      case 'interval': return intervalLabel(dot.notePc) ?? '?';
    }
  }

  /**
   * Fill for a note given the current colorMode.
   * Falls back to FALLBACK_FILL (gray) whenever the chosen attribute is unavailable.
   */
  function noteFill(notePc: number | null, scaleDeg: string|null, chordDeg: string|null): string {
    switch (colorMode) {
      case 'scale':    return degreeToFill(scaleDeg ?? chordDeg);
      case 'chord':    return degreeToFill(chordDeg ?? scaleDeg);
      case 'pitch':    return notePc !== null ? (PITCH_CLASS_HEX[notePc] ?? FALLBACK_FILL) : FALLBACK_FILL;
      case 'interval': return intervalFill(notePc);
      case 'none':     return FALLBACK_FILL;
    }
  }

  function getDotFill(dot: DotData): string {
    return noteFill(dot.notePc, dot.scaleDeg, dot.chordDeg);
  }

  function getOpenSubLabel(row: RowData): string | null {
    switch (labelMode) {
      case 'scale':    return row.scaleDeg;
      case 'chord':    return row.chordDeg;
      case 'pitch':    return null;  // string name IS the note name
      case 'pitchOct': return row.midi !== null ? midiToScientificNote(row.midi) : null;
      case 'interval': return intervalLabel(row.notePc);
    }
  }

  function getOpenCellFill(row: RowData): string | undefined {
    if (!row.isOpen) return undefined;
    switch (colorMode) {
      case 'scale':
      case 'chord':    return noteFill(row.notePc, row.scaleDeg, row.chordDeg);
      case 'pitch':    return row.notePc !== null ? (PITCH_CLASS_HEX[row.notePc] ?? FALLBACK_FILL) : FALLBACK_FILL;
      case 'interval': return intervalFill(row.notePc);
      // 'none' — dots are uncolored, but open strings still show their degree so
      // the player can see which open strings belong to the chord.
      case 'none':     return degreeToFill(row.scaleDeg ?? row.chordDeg);
    }
  }

  // ── Derived layout ────────────────────────────────────────────────────────

  const showNut = windowStart === 0 && frets === 'absolute';
  const cols = Array.from({ length: numFrets }, (_, i) => windowStart + i);
  const nc   = cols.length;

  const nutCellCls = showNut
    ? 'p-0 bg-gray-600 dark:bg-gray-300'
    : 'box-border border-r border-dashed border-gray-400 p-0 dark:border-gray-500';

  const colorModes: ColorBy[] = ['pitch', 'interval', 'none'];
  if (chordData) colorModes.unshift('chord');
  if (scaleData) colorModes.unshift('scale');

  const COLOR_LABEL: Record<ColorBy, string> = {
    scale: 'scale', chord: 'chord', pitch: 'pitch', interval: 'interval', none: 'none',
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="inline-flex flex-col gap-1">
      {/* Label mode toggle */}
      <div className="flex items-center gap-2">
        <span className="w-10 text-right text-[9px] font-mono text-gray-400 dark:text-gray-500">label</span>
        <div className="flex overflow-hidden rounded border border-gray-300 w-fit dark:border-gray-600">
          {availableModes.map((m) => (
            <button
              key={m}
              onClick={() => setLabelMode(m)}
              className={`px-2 py-0.5 text-[10px] font-mono transition-colors ${
                labelMode === m
                  ? 'bg-gray-700 text-white dark:bg-gray-300 dark:text-gray-900'
                  : 'bg-white text-gray-500 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
              }`}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      {/* Color mode toggle */}
      <div className="flex items-center gap-2">
        <span className="w-10 text-right text-[9px] font-mono text-gray-400 dark:text-gray-500">color</span>
        <div className="flex overflow-hidden rounded border border-gray-300 w-fit dark:border-gray-600">
          {colorModes.map((m) => (
            <button
              key={m}
              onClick={() => setColorMode(m)}
              className={`px-2 py-0.5 text-[10px] font-mono transition-colors ${
                colorMode === m
                  ? 'bg-gray-700 text-white dark:bg-gray-300 dark:text-gray-900'
                  : 'bg-white text-gray-500 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
              }`}
            >
              {COLOR_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="block w-fit max-w-full min-w-0 overflow-x-auto rounded border border-gray-400 bg-amber-50 dark:border-gray-600 dark:bg-gray-900/80">
        <table className="table-fixed w-max border-collapse text-xs text-stone-700 dark:text-stone-300">
          <colgroup>
            <col style={{ width: `${LABEL_W}px` }} />
            <col style={{ width: `${NUT_W}px`   }} />
            {cols.map(f => <col key={f} style={{ width: `${FRET_W}px` }} />)}
          </colgroup>

          <tbody>
            {rows.map((row, ri) => {
              const openFill   = getOpenCellFill(row);
              const subLabel   = row.isOpen ? getOpenSubLabel(row) : null;
              const isColored  = openFill !== undefined;
              const isPlaying  = playingRows.has(ri);

              const warpBelow  = showWarps && ri < rows.length - 1 ? (rowWarps[ri]      ?? null) : null;
              const hasWarpB   = warpBelow !== null && warpBelow.warp !== 0;
              const warpBN     = hasWarpB ? Math.abs(warpBelow!.warp) : 0;

              const warpAbove  = showWarps && ri > 0 ? (rowWarps[ri - 1] ?? null) : null;
              const hasWarpA   = warpAbove !== null && warpAbove.warp !== 0;
              const warpAN     = hasWarpA ? Math.abs(warpAbove!.warp) : 0;

              const warpTitle  = hasWarpB
                ? `${SEMITONE_TO_INTERVAL[warpBelow!.semitones] ?? warpBelow!.semitones + 'st'} (${warpBelow!.warp > 0 ? '+' : ''}${warpBelow!.warp} from P4)`
                : undefined;
              const warpBorder = hasWarpB ? ' border-b-2 border-b-red-500/40 dark:border-b-red-400/35' : '';

              return (
                <tr
                  key={`${row.tune}-${ri}`}
                  className={isPlaying ? 'bg-yellow-200/60 dark:bg-yellow-400/15' : ''}
                  title={warpTitle}
                >
                  <th
                    scope="row"
                    className={`relative box-border overflow-visible border-r border-gray-400 px-0 py-0 font-mono text-[11px] leading-tight dark:border-gray-600`}
                    style={isColored ? { backgroundColor: openFill } : undefined}
                  >
                    <span className={`flex h-12 flex-col items-center justify-center gap-0.5 ${isColored ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                      {row.tune}
                      {subLabel && (
                        <span className="text-[8px] font-mono leading-none opacity-90">{subLabel}</span>
                      )}
                    </span>
                  </th>

                  <td aria-hidden className={nutCellCls} />

                  {cols.map((fret, ci) => {
                    const dot     = row.dots.find(d => d.fret === fret);
                    const isFirst = ci === 0;
                    const isLast  = ci === nc - 1;
                    return (
                      <td
                        key={fret}
                        className={`relative box-border h-12 border-r border-gray-300 px-0 dark:border-gray-700 ${isLast ? 'border-r-0' : ''}${warpBorder}`}
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-[2px] -translate-y-1/2 bg-gray-400 dark:bg-gray-600" aria-hidden />
                        {dot && (
                          <div className="relative z-10 flex h-full items-center justify-center">
                            <span className={DOT_CLS} style={{ backgroundColor: getDotFill(dot) }}>
                              {getDotLabel(dot)}
                            </span>
                          </div>
                        )}

                        {/* Warp below — LEFT side: top-half arm sits ABOVE the border (bottom:0 in this row) */}
                        {hasWarpB && isFirst && warpBelow!.warp < 0 && (
                          <div className="pointer-events-none absolute bottom-0 left-0 z-10 select-none">
                            <WarpHalfArrow half="top" dir="left" n={warpBN} />
                          </div>
                        )}
                        {/* Warp below — RIGHT side: top-half arm sits ABOVE the border */}
                        {hasWarpB && isLast && warpBelow!.warp > 0 && (
                          <div className="pointer-events-none absolute bottom-0 right-0 z-10 select-none">
                            <WarpHalfArrow half="top" dir="right" n={warpBN} />
                          </div>
                        )}

                        {/* Warp above — LEFT side: bottom-half arm sits BELOW the border (top:0 in this row) */}
                        {hasWarpA && isFirst && warpAbove!.warp > 0 && (
                          <div className="pointer-events-none absolute top-0 left-0 z-10 select-none">
                            <WarpHalfArrow half="bottom" dir="left" n={warpAN} />
                          </div>
                        )}
                        {/* Warp above — RIGHT side: bottom-half arm sits BELOW the border */}
                        {hasWarpA && isLast && warpAbove!.warp < 0 && (
                          <div className="pointer-events-none absolute top-0 right-0 z-10 select-none">
                            <WarpHalfArrow half="bottom" dir="right" n={warpAN} />
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}


            {/* Footer */}
            <tr className="border-t border-gray-300 bg-amber-100/70 dark:border-gray-700 dark:bg-gray-800/90">
              <th className="box-border border-r border-gray-500 px-0 py-1 text-center font-mono text-[10px] text-gray-500 dark:border-gray-600 dark:text-gray-400">
                {play ? (
                  <button
                    type="button"
                    disabled={!canPlay}
                    onClick={handlePlay}
                    aria-label={guitarReady ? 'Play chord' : 'Enable guitar audio in the sidebar first'}
                    title={guitarReady ? 'Play chord' : 'Enable guitar audio in the sidebar first'}
                    className="mx-auto flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-amber-200/80 hover:text-gray-800 disabled:opacity-35 dark:text-gray-400 dark:hover:bg-gray-700/80 dark:hover:text-stone-100"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                      <path d="M6.3 4.2c0-.8.9-1.3 1.6-.9l9.2 5.8c.7.4.7 1.4 0 1.8l-9.2 5.8c-.7.4-1.6-.1-1.6-.9V4.2z" />
                    </svg>
                  </button>
                ) : (
                  showNut ? 'fret' : '~'
                )}
              </th>
              <td aria-hidden className={nutCellCls} />
              {cols.map((fret, ci) => (
                <td
                  key={fret}
                  className={`box-border border-r border-gray-300 px-0 py-1 text-center font-mono text-[10px] text-gray-500 dark:border-gray-700 dark:text-gray-400 ${ci === nc - 1 ? 'border-r-0' : ''}`}
                >
                  {frets === 'absolute'
                    ? `${fret}`
                    : (() => { const r = fret - refFret; return r > 0 ? `+${r}` : `${r}`; })()
                  }
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
