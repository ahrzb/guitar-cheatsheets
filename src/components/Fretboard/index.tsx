/**
 * Fretboard — composable fretboard diagram for any number of strings.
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

import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from 'react';
import { PITCH_CLASS_HEX } from '../../utils/musicDegrees';
import { midiToScientificNote, PITCH_CLASS_NAMES } from '../../utils/noteLabel';
import type { ColorBy } from '../../types/colorMode';
import { useGuitarAudio } from '../../audio/useGuitarAudio';
import { playMidiNote } from '../../audio/electricGuitar';

import { SEMITONE_TO_INTERVAL } from './musicData';
import { FALLBACK_FILL, INTERVAL_DEGREE, degreeToFill, degreeFromPc, type IntervalTable } from './helpers';
import { buildChordRows, type RowData, type DotData } from './buildChordRows';
import { WarpHalfArrow } from './WarpHalfArrow';
import { useChordPlayback } from './useChordPlayback';

export { Note, String, type NoteProps, type StringProps } from './descriptors';
export type { FretboardProps };

// ─── Label modes ──────────────────────────────────────────────────────────────

export type LabelMode = 'scale' | 'chord' | 'pitch' | 'pitchOct' | 'interval';

// ─── Layout constants ─────────────────────────────────────────────────────────

const LABEL_W = 36;
const NUT_W   = 5;
const FRET_W  = 40;

const DOT_CLS =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold leading-none text-white';

// ─── Fretboard ────────────────────────────────────────────────────────────────

type FretboardProps = {
  // ── Tonal context ────────────────────────────────────────────────────────────

  /**
   * Root / tonic note name, e.g. `"A"`, `"Bb"`, `"F#"`.
   * Required whenever you want interval-relative coloring or labeling (`colorMode='interval'`,
   * `'scale'`, or `'chord'`).  Also serves as the origin for `fretRef` auto-detection.
   *
   * If omitted and a `scale` or `chordQuality` is set, the tonic is inferred from the first
   * `Note` child that carries both a `fret`/`note` and a `scaleDegree` prop.
   */
  tonic?:        string;

  /**
   * Named scale for automatic degree computation, e.g. `"major"`, `"dorian"`, `"naturalMinor"`.
   * When set, every note's pitch class is looked up against the scale intervals and a degree
   * label (`"1"`, `"b3"`, `"5"`, …) is assigned automatically — you do NOT need to pass
   * `scaleDegree` on individual `Note` children.
   *
   * Requires `tonic` (or an inferrable tonic).  Sets the default `colorMode` and `labelMode`
   * to `'scale'`.
   *
   * Available keys: `"major"` `"naturalMinor"` `"dorian"` `"phrygian"` `"lydian"`
   *                 `"mixolydian"` `"locrian"`.
   *
   * **Tip — manual degree workflow:** If your scale isn't in the list (e.g. pentatonic,
   * custom), skip this prop and instead pass `scaleDegree` on each `Note` child explicitly,
   * then use `colorMode='interval'` so open-string headers are colored from `tonic` alone
   * without needing scale data.
   */
  scale?:        string;

  /**
   * Named chord quality for automatic chord-degree computation, e.g. `"maj"`, `"m7"`, `"dom7"`.
   * Works the same as `scale` but maps intervals to chord tones (`"R"`, `"3"`, `"b7"`, …).
   * Sets the default `colorMode` and `labelMode` to `'chord'`.
   * Can be combined with `scale` — the scale takes precedence for `colorMode='scale'`.
   */
  chordQuality?: string;

  // ── Fret window ──────────────────────────────────────────────────────────────

  /**
   * How `Note fret={n}` values on children are interpreted.  Defaults to `'relative'`.
   *
   *   `'relative'` — `fret` is an offset from `fretRef`.
   *     • fret=0 → fretRef, fret=1 → fretRef+1, fret=-1 → fretRef-1.
   *     • Use for movable shapes (Triads page): the numbers stay the same regardless of
   *       where on the neck the window is placed.
   *     • When `lowestFret` is not set the window is auto-centered around the detected notes.
   *
   *   `'absolute'` — `fret` is the actual neck fret number (1 = 1st fret, 12 = 12th, …).
   *     • Use for full-neck scale diagrams (Scales page) where specific positions matter.
   *     • When `lowestFret` is not set and `frets='absolute'`, the window starts at 0,
   *       which shows the nut; the first column rendered is fret 1 (the nut bar represents
   *       fret 0 / open strings).
   *
   * When `note` or `scaleDegree` is given on a `Note` (without an explicit `fret`), the
   * nearest matching fret within the window is inferred automatically in both modes.
   */
  frets?:        'absolute' | 'relative';

  /**
   * The absolute neck fret that maps to column 0 in the footer and acts as the origin for
   * `frets='relative'` note offsets.  Defaults to `lowestFret`.
   *
   * Useful when you want the window to show some frets *below* the reference point:
   *   `lowestFret={3} fretRef={5}` → window is frets 3–7, footer labels are -2, -1, 0, +1, +2,
   *   and `Note fret={0}` lands on absolute fret 5.
   *
   * For movable chord shapes (Triads), set both `lowestFret` and `fretRef` to the shape's
   * minimum fret so that `Note fret={0}` = the lowest note in the shape.
   */
  fretRef?:      number;

  /**
   * First absolute neck fret included in the display window.
   *
   * Omit for auto-detection:
   *   • `frets='relative'` with `fretRef` set  → `fretRef − ⌊(numFrets−1)/2⌋`
   *   • `frets='relative'` without `fretRef`   → centered on detected note range;
   *     open strings (`String open`) are excluded from detection so they never pull
   *     the window toward fret 0.
   *   • `frets='absolute'` without `lowestFret` → 0 (shows nut; first column is fret 1).
   */
  lowestFret?:   number;

  /**
   * Number of fret columns to render.  Defaults to 5.
   *
   * When `frets='absolute'` and the nut is shown (lowestFret=0 or omitted), the nut bar
   * occupies the fret-0 slot visually — the `numFrets` columns begin at fret 1.
   * So `numFrets={24}` shows frets 1–24, which covers a standard guitar neck.
   */
  numFrets?:     number;

  // ── Visual modes ─────────────────────────────────────────────────────────────

  /**
   * Controls what text is shown inside each dot.  Defaults to `'scale'` when a scale is
   * set, `'chord'` when only chordQuality is set, `'pitch'` otherwise.
   *
   *   `'scale'`     — scale degree label from the `Note` child's `scaleDegree` prop or from
   *                   the auto-computed scale data (requires `scale` prop).
   *   `'chord'`     — chord-tone label (requires `chordQuality` prop).
   *   `'pitch'`     — note name, e.g. `"F#"`.
   *   `'pitchOct'`  — scientific pitch, e.g. `"F#4"` (requires MIDI data).
   *   `'interval'`  — interval from tonic: `"R"`, `"m3"`, `"P5"`, … (requires `tonic`).
   *
   * Open-string header sub-labels follow the same mode; modes that depend on unavailable
   * data silently show nothing below the string name.
   */
  labelMode?:    LabelMode;

  /**
   * What drives the color of each dot and open-string header.
   * Defaults to `'scale'` when a scale is set, `'chord'` when only chordQuality is set,
   * `'pitch'` otherwise.
   *
   *   `'scale'`    — colored by scale degree; requires `scaleDeg` on the row/dot (either from
   *                  the `scale` prop or from explicit `scaleDegree` on `Note` children).
   *                  Open-string headers are gray if scaleDeg is unavailable.
   *   `'chord'`    — colored by chord tone; same caveat as `'scale'`.
   *   `'pitch'`    — colored by absolute pitch class; always works.
   *   `'interval'` — colored by interval from tonic; requires `tonic`; always works for open
   *                  strings.  **Use this when passing `scaleDegree` manually on `Note` children
   *                  instead of using the `scale` prop** — it gives the same degree colors
   *                  without needing scale data, so open-string headers are colored correctly.
   *   `'none'`     — dots uncolored (gray); open strings still show their degree color.
   */
  colorMode?:    ColorBy;

  // ── Open strings ─────────────────────────────────────────────────────────────
  //
  // Mark a `String` child with `open={true}` when that string's open note belongs to the
  // current scale/chord.  The string's `<th>` header cell is then colored and labeled
  // (using `colorMode` / `labelMode`) instead of rendering a dot at fret 0.
  //
  // Color is derived from the row's `notePc` + the active `colorMode`:
  //   • 'interval' / 'pitch'  → always colored (only needs `tonic` / `notePc`).
  //   • 'scale' / 'chord'     → colored only when scale/chord data is available via the
  //                             `scale` / `chordQuality` props.  If you manage degrees
  //                             manually via `Note scaleDegree`, use `colorMode='interval'`.
  //
  // Do NOT also pass a fret-0 `Note` child on an open string — the header already
  // represents that position.  Start your note loop from fret 1.

  // ── Playback ─────────────────────────────────────────────────────────────────

  /** Enable playback. `'arpeggio'` = bass→treble one note at a time; `'chord'` = all at once;
   *  `'custom'` = order defined by `Note playSeq` props. */
  play?:         'arpeggio' | 'chord' | 'custom';

  /** Show the built-in ▶ play button in the footer.  Defaults to `true`.
   *  Set to `false` when a parent provides its own transport or the diagram is purely visual. */
  showPlayButton?: boolean;

  // ── Highlighting ─────────────────────────────────────────────────────────────

  /**
   * Scale degree labels whose dots should show a highlight ring (same style as playback).
   * Useful for previewing a chord on hover: pass `['1', '3', '5']` to light up all
   * root/third/fifth dots without triggering audio.
   */
  highlightDegrees?: string[];

  /**
   * String tune names (e.g. `"e"`, `"B"`) whose open-string header cells should show a
   * highlight ring.  Used by the Chords page to indicate which open strings are part of
   * the hovered voicing.
   */
  highlightedOpenTunes?: ReadonlySet<string>;

  /**
   * When `false`, suppresses the translucent ghost-dot that previews what note would land
   * on an empty cell when the pointer hovers over it.  Defaults to `true`.
   * Turn off for static reference diagrams (Triads page) where hover noise is distracting.
   */
  showGhostPreview?: boolean;

  // ── Interaction callbacks ─────────────────────────────────────────────────────

  /** Called when the pointer enters a fret cell; called with `null` on mouse-leave from
   *  the whole diagram. */
  onCellHover?: (cell: { tune: string; fret: number } | null) => void;

  /** Called when a fret cell is clicked. */
  onCellClick?: (tune: string, fret: number) => void;

  /**
   * When `true`, clicking a dot plays that note via the guitar sampler.
   * If audio hasn't been enabled yet, the first click automatically starts loading.
   * A "Loading audio…" strip appears below the fretboard while samples load.
   */
  clickToPlay?: boolean;

  // ── Layout ───────────────────────────────────────────────────────────────────

  /**
   * When `true`, the diagram stretches to fill its container width (with `overflow-x-auto`
   * for very narrow screens).  When `false` (default), the diagram is exactly as wide as
   * its content — suitable for inline or card contexts (Triads page).
   */
  fluid?: boolean;

  /**
   * Maximum pixel width when `fluid` is `true`.  Creates three responsive zones:
   *   • below natural content width       → scrollable
   *   • between natural width and maxWidth → stretches to fill
   *   • above maxWidth                    → capped at maxWidth
   * No effect when `fluid` is `false`.
   */
  maxWidth?: number;

  /** Override open-string MIDI note numbers.  Defaults to standard guitar tuning
   *  (`{ E: 40, A: 45, D: 50, G: 55, B: 59, e: 64 }`). */
  openStringMidis?: Record<string, number>;

  /** Show warp indicators between adjacent string pairs whose interval deviates from a
   *  perfect fourth.  Useful for diagrams that span the G–B string break.  Defaults to `false`. */
  showWarps?: boolean;

  /** `String` and `Note` descriptor children. */
  children:      ReactNode;
};

/** Imperative handle exposed via `ref` — lets a parent trigger playback without a visible button. */
export type FretboardHandle = {
  play:       () => void;
  canPlay:    boolean;
  /** Arpeggiate the chord defined by the given scale degree labels (e.g. ['1','3','5']). */
  playChord:  (scaleDegrees: string[]) => void;
  /** Arpeggiate specific (tune, fret) positions — used by the Chords page. */
  playFrets:  (fretsToPlay: Array<{ tune: string; fret: number }>) => void;
};

export const Fretboard = forwardRef<FretboardHandle, FretboardProps>(function Fretboard({
  tonic,
  scale,
  chordQuality,
  frets           = 'relative',
  fretRef,
  labelMode:      labelModeProp,
  colorMode:      colorModeProp,
  play,
  showPlayButton  = true,
  openStringMidis,
  showWarps       = false,
  highlightDegrees,
  highlightedOpenTunes,
  showGhostPreview    = true,
  onCellHover,
  onCellClick,
  clickToPlay     = false,
  fluid           = false,
  maxWidth,
  lowestFret,
  numFrets        = 5,
  children,
}: FretboardProps, ref) {
  const { ready: guitarReady, loading: audioLoading, enableAudio } = useGuitarAudio();

  const { tonicPc, scaleData, chordData, windowStart, refFret, midiMap, rows, rowWarps } =
    buildChordRows({ tonic, scale, chordQuality, frets, fretRef, lowestFret, numFrets, openStringMidis, showWarps, children });

  const defaultMode: LabelMode    = scaleData ? 'scale' : chordData ? 'chord' : 'pitch';
  const defaultColorMode: ColorBy = scaleData ? 'scale' : chordData ? 'chord' : 'pitch';

  const labelMode = labelModeProp ?? defaultMode;
  const colorMode = colorModeProp ?? defaultColorMode;

  const { canPlay, handlePlay, handlePlayChord, handlePlayFrets, playingDotKeys } = useChordPlayback({ play, rows, midiMap, guitarReady });

  // Pre-build a Set so the per-dot isLit check is O(1).
  const highlightDegreeSet = useMemo(
    () => new Set(highlightDegrees ?? []),
    [highlightDegrees],
  );

  useImperativeHandle(ref, () => ({ play: handlePlay, canPlay, playChord: handlePlayChord, playFrets: handlePlayFrets }), [handlePlay, canPlay, handlePlayChord, handlePlayFrets]);

  const [hoveredCell, setHoveredCell] = useState<{ tune: string; fret: number } | null>(null);

  // ── Click-to-play flash ───────────────────────────────────────────────────
  const [clickFlashKeys, setClickFlashKeys] = useState<ReadonlySet<string>>(new Set());

  const flashDotKey = useCallback((dotKey: string) => {
    setClickFlashKeys(prev => new Set(prev).add(dotKey));
    setTimeout(() => {
      setClickFlashKeys(prev => { const n = new Set(prev); n.delete(dotKey); return n; });
    }, 400);
  }, []);

  const handleClickPlay = useCallback((dot: DotData | undefined) => {
    if (!clickToPlay) return;
    if (!guitarReady && !audioLoading) {
      void enableAudio();
      return;
    }
    if (guitarReady && dot?.midi != null) {
      playMidiNote(dot.midi, 0.4);
      flashDotKey(dot.dotKey);
    }
  }, [clickToPlay, guitarReady, audioLoading, enableAudio, flashDotKey]);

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
  const cols = Array.from({ length: numFrets }, (_, i) => (showNut ? 1 : windowStart) + i);
  const nc   = cols.length;

  const nutCellCls = showNut
    ? 'p-0 bg-gray-600 dark:bg-gray-300'
    : 'box-border border-r border-dashed border-gray-400 p-0 dark:border-gray-500';

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      className={`${fluid ? 'w-full' : 'w-fit'} min-w-0 overflow-x-auto rounded border border-gray-400 bg-amber-50 dark:border-gray-600 dark:bg-gray-900/80`}
      style={fluid && maxWidth != null ? { maxWidth: `${maxWidth}px` } : undefined}
      onMouseLeave={() => { setHoveredCell(null); onCellHover?.(null); }}
    >
        <table
          className="table-fixed border-collapse text-xs text-stone-700 dark:text-stone-300"
          style={fluid
            ? { width: '100%', minWidth: `${LABEL_W + NUT_W + numFrets * FRET_W}px` }
            : { width: `${LABEL_W + NUT_W + numFrets * FRET_W}px` }
          }
        >
          <colgroup>
            <col style={{ width: `${LABEL_W}px` }} />
            <col style={{ width: `${NUT_W}px`   }} />
            {cols.map(f => <col key={f} style={fluid ? undefined : { width: `${FRET_W}px` }} />)}
          </colgroup>

          <tbody>
            {rows.map((row, ri) => {
              const openFill   = getOpenCellFill(row);
              const subLabel   = row.isOpen ? getOpenSubLabel(row) : null;
              const isColored  = openFill !== undefined;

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
                  title={warpTitle}
                >
                  <th
                    scope="row"
                    className={`relative box-border overflow-visible border-r border-gray-400 px-0 py-0 font-mono text-[11px] leading-tight dark:border-gray-600 ${row.isOpen && highlightedOpenTunes?.has(row.tune) ? 'ring-2 ring-inset ring-white' : ''}${clickToPlay && row.isOpen ? ' cursor-pointer' : ''}`}
                    style={isColored ? { backgroundColor: openFill } : undefined}
                    onClick={row.isOpen ? () => handleClickPlay({ fret: 0, notePc: row.notePc ?? 0, midi: row.midi, scaleDeg: row.scaleDeg, chordDeg: row.chordDeg, noteName: row.noteName ?? row.tune, explicitLabel: null, dotKey: `${row.tune}:0`, secondary: false, highlight: false, playSeq: null }) : undefined}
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
                        className={`relative box-border h-12 border-r border-gray-300 px-0 dark:border-gray-700 ${isLast ? 'border-r-0' : ''}${warpBorder}${clickToPlay && dot ? ' cursor-pointer' : ''}`}
                        onMouseEnter={() => { setHoveredCell({ tune: row.tune, fret }); onCellHover?.({ tune: row.tune, fret }); }}
                        onClick={() => { onCellClick?.(row.tune, fret); handleClickPlay(dot); }}
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-[2px] -translate-y-1/2 bg-gray-400 dark:bg-gray-600" aria-hidden />
                        {showGhostPreview && !dot && hoveredCell?.tune === row.tune && hoveredCell?.fret === fret && (() => {
                          const openMidi = midiMap[row.tune];
                          if (openMidi === undefined) return null;
                          const ghostMidi   = openMidi + fret;
                          const ghostPc     = ((ghostMidi % 12) + 12) % 12;
                          const ghostScale  = scaleData  && tonicPc !== null ? degreeFromPc(ghostPc, tonicPc, scaleData)  : null;
                          const ghostChord  = chordData  && tonicPc !== null ? degreeFromPc(ghostPc, tonicPc, chordData)  : null;
                          const ghostDot: DotData = {
                            fret, notePc: ghostPc, midi: ghostMidi,
                            scaleDeg: ghostScale, chordDeg: ghostChord,
                            noteName: PITCH_CLASS_NAMES[ghostPc] ?? '?',
                            explicitLabel: null,
                            dotKey: `${row.tune}:${fret}:preview`,
                            secondary: false, highlight: false, playSeq: null,
                          };
                          return (
                            <div className="pointer-events-none relative z-10 flex h-full items-center justify-center">
                              <span
                                className={`${DOT_CLS} opacity-40`}
                                style={{ backgroundColor: getDotFill(ghostDot) }}
                              >
                                {getDotLabel(ghostDot)}
                              </span>
                            </div>
                          );
                        })()}
                        {dot && (() => {
                          const isLit = dot.highlight || playingDotKeys.has(dot.dotKey) || clickFlashKeys.has(dot.dotKey)
                            || (dot.scaleDeg != null && highlightDegreeSet.has(dot.scaleDeg));
                          if (dot.secondary) {
                            return (
                              <div className="relative z-10 flex h-full items-center justify-center">
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-gray-400 text-[8px] font-mono text-gray-400 dark:border-gray-500 dark:text-gray-500">
                                  {getDotLabel(dot)}
                                </span>
                              </div>
                            );
                          }
                          return (
                            <div className="relative z-10 flex h-full items-center justify-center">
                              <span
                                className={`${DOT_CLS} ${isLit ? 'ring-2 ring-white ring-offset-1 ring-offset-transparent' : ''}`}
                                style={{ backgroundColor: getDotFill(dot) }}
                              >
                                {getDotLabel(dot)}
                              </span>
                            </div>
                          );
                        })()}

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
                {play && showPlayButton ? (
                  <button
                    type="button"
                    disabled={!canPlay}
                    onClick={handlePlay}
                    aria-label={guitarReady ? 'Play' : 'Enable guitar audio in the sidebar first'}
                    title={guitarReady ? 'Play' : 'Enable guitar audio in the sidebar first'}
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
  );
});
