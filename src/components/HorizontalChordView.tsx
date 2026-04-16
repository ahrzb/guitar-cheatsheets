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

import { useState, useCallback, useEffect, useMemo, useRef, Children, isValidElement, type ReactNode } from 'react';
import { DEGREE_SEMITONES, DEGREE_HEX, PITCH_CLASS_HEX } from '../utils/musicDegrees';
import { PITCH_CLASS_NAMES, parseNoteToPitchClass, midiToScientificNote } from '../utils/noteLabel';
import type { ColorBy } from '../types/colorMode';
import { canPlayGuitarPhrase, playGuitarPhrase } from '../audio/guitarPhrase';
import { useGuitarAudio } from '../audio/useGuitarAudio';

// ─── Scale definitions ────────────────────────────────────────────────────────

const SCALES: Record<string, { intervals: readonly number[]; degrees: readonly string[] }> = {
  major:        { intervals: [0,2,4,5,7,9,11],  degrees: ['1','2','3','4','5','6','7'] },
  naturalMinor: { intervals: [0,2,3,5,7,8,10],  degrees: ['1','2','b3','4','5','b6','b7'] },
  dorian:       { intervals: [0,2,3,5,7,9,10],  degrees: ['1','2','b3','4','5','6','b7'] },
  phrygian:     { intervals: [0,1,3,5,7,8,10],  degrees: ['1','b2','b3','4','5','b6','b7'] },
  lydian:       { intervals: [0,2,4,6,7,9,11],  degrees: ['1','2','3','#4','5','6','7'] },
  mixolydian:   { intervals: [0,2,4,5,7,9,10],  degrees: ['1','2','3','4','5','6','b7'] },
  locrian:      { intervals: [0,1,3,5,6,8,10],  degrees: ['1','b2','b3','4','b5','b6','b7'] },
};

// ─── Chord quality definitions ────────────────────────────────────────────────

const CHORD_QUALITIES: Record<string, { intervals: readonly number[]; degrees: readonly string[] }> = {
  major:  { intervals: [0, 4, 7],      degrees: ['1', '3', '5'] },
  minor:  { intervals: [0, 3, 7],      degrees: ['1', 'b3', '5'] },
  dim:    { intervals: [0, 3, 6],      degrees: ['1', 'b3', 'b5'] },
  aug:    { intervals: [0, 4, 8],      degrees: ['1', '3', '#5'] },
  dom7:   { intervals: [0, 4, 7, 10],  degrees: ['1', '3', '5', 'b7'] },
  maj7:   { intervals: [0, 4, 7, 11],  degrees: ['1', '3', '5', '7'] },
  min7:   { intervals: [0, 3, 7, 10],  degrees: ['1', 'b3', '5', 'b7'] },
  dim7:   { intervals: [0, 3, 6, 9],   degrees: ['1', 'b3', 'b5', 'bb7'] },
  hdim7:  { intervals: [0, 3, 6, 10],  degrees: ['1', 'b3', 'b5', 'b7'] },
  sus2:   { intervals: [0, 2, 7],      degrees: ['1', '2', '5'] },
  sus4:   { intervals: [0, 5, 7],      degrees: ['1', '4', '5'] },
};

// ─── Interval name map ────────────────────────────────────────────────────────

const SEMITONE_TO_INTERVAL: Record<number, string> = {
  0: 'R',  1: 'm2', 2: 'M2', 3: 'm3', 4: 'M3',
  5: 'P4', 6: 'TT', 7: 'P5', 8: 'm6', 9: 'M6',
  10: 'm7', 11: 'M7',
};

// ─── Label modes ──────────────────────────────────────────────────────────────

type LabelMode = 'scale' | 'chord' | 'pitch' | 'pitchOct' | 'interval';

const MODE_LABEL: Record<LabelMode, string> = {
  scale:    'scale',
  chord:    'chord',
  pitch:    'pitch',
  pitchOct: 'pitch+oct',
  interval: 'interval',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FALLBACK_FILL = '#6b7280';

/** Semitone offset → degree label, used to map intervals to DEGREE_HEX colors. */
const INTERVAL_DEGREE: Record<number, string> = {
  0: '1',  1: 'b2', 2: '2',  3: 'b3', 4: '3',
  5: '4',  6: 'b5', 7: '5',  8: 'b6', 9: '6',
  10: 'b7', 11: '7',
};

type IntervalTable = { intervals: readonly number[]; degrees: readonly string[] };

function degreeToFill(degree: string | null): string {
  return degree ? ((DEGREE_HEX as Record<string, string>)[degree] ?? FALLBACK_FILL) : FALLBACK_FILL;
}

function degreeFromPc(notePc: number, tonicPc: number, table: IntervalTable): string | null {
  const interval = ((notePc - tonicPc) % 12 + 12) % 12;
  const idx = table.intervals.indexOf(interval);
  return idx >= 0 ? (table.degrees[idx] ?? null) : null;
}

type ResolvedNote = { notePc: number; noteName: string; degree: string | null; fill: string };

function resolveFromDegree(degree: string, tonicPc: number): ResolvedNote {
  const st = (DEGREE_SEMITONES as Record<string, number>)[degree] ?? 0;
  const notePc = (tonicPc + st) % 12;
  return { notePc, noteName: PITCH_CLASS_NAMES[notePc] ?? '?', degree, fill: degreeToFill(degree) };
}

function resolveFromNoteName(name: string, tonicPc: number | null, table: IntervalTable | null): ResolvedNote {
  const notePc = parseNoteToPitchClass(name) ?? 0;
  const degree = (tonicPc !== null && table) ? degreeFromPc(notePc, tonicPc, table) : null;
  return { notePc, noteName: PITCH_CLASS_NAMES[notePc] ?? name, degree, fill: degreeToFill(degree) };
}

function resolveFromPc(notePc: number, tonicPc: number | null, table: IntervalTable | null): ResolvedNote {
  const degree = (tonicPc !== null && table) ? degreeFromPc(notePc, tonicPc, table) : null;
  return { notePc, noteName: PITCH_CLASS_NAMES[notePc] ?? '?', degree, fill: degreeToFill(degree) };
}

function fretInWindow(notePc: number, openPc: number, lo: number, n: number): number | null {
  const base = ((notePc - openPc) % 12 + 12) % 12;
  for (let oct = 0; oct <= 5; oct++) {
    const f = base + oct * 12;
    if (f >= lo && f < lo + n) return f;
  }
  return null;
}

// ─── Auto-center helpers ──────────────────────────────────────────────────────

/**
 * Scan children to find the "natural" absolute fret of every notated note,
 * searching from fret 0 within the first 12 frets (first octave on each string).
 * Used for auto-centering the window before the main row build.
 */
function detectNaturalFrets(
  children: ReactNode,
  tonicPc: number | null,
): number[] {
  const result: number[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (!isFretString(child.type)) return;
    const { tune, open, children: sc } = child.props as StringProps;
    if (open) return;
    const openPc = parseNoteToPitchClass(tune) ?? 0;
    Children.forEach(sc, (nc) => {
      if (!isValidElement(nc) || !isNote(nc.type)) return;
      const p = nc.props as NoteProps;
      if (p.fret !== undefined) {
        // Explicit relative fret (relative to refFret=0 in this pre-pass).
        result.push(p.fret);
        return;
      }
      let notePc: number | null = null;
      if (p.scaleDegree && tonicPc !== null) {
        const st = (DEGREE_SEMITONES as Record<string, number>)[p.scaleDegree] ?? 0;
        notePc = (tonicPc + st) % 12;
      } else if (p.note) {
        notePc = parseNoteToPitchClass(p.note);
      }
      if (notePc !== null) {
        const f = fretInWindow(notePc, openPc, 0, 12);
        if (f !== null) result.push(f);
      }
    });
  });
  return result;
}

// ─── Tonic inference ──────────────────────────────────────────────────────────

function inferTonicPc(children: ReactNode): number | null {
  let result: number | null = null;
  Children.forEach(children, (child) => {
    if (result !== null) return;
    if (!isValidElement(child) || !isFretString(child.type)) return;
    const { tune, open = false, children: sc } = child.props as StringProps;
    if (open) return;
    const openPc = parseNoteToPitchClass(tune);
    if (openPc === null) return;
    Children.forEach(sc, (nc) => {
      if (result !== null) return;
      if (!isValidElement(nc) || !isNote(nc.type)) return;
      const p = nc.props as NoteProps;
      if (!p.scaleDegree) return;
      let notePc: number | null = null;
      if (p.note) notePc = parseNoteToPitchClass(p.note);
      else if (p.fret !== undefined) notePc = (openPc + p.fret) % 12;
      if (notePc === null) return;
      const st = (DEGREE_SEMITONES as Record<string, number>)[p.scaleDegree];
      if (st === undefined) return;
      result = ((notePc - st) % 12 + 12) % 12;
    });
  });
  return result;
}

// ─── Public data-descriptor components ───────────────────────────────────────

export type NoteProps = {
  /**
   * The pitch of this note. Three formats accepted:
   *   - Pitch class:      `"E"`, `"F#"`, `"Bb"`   — no octave; fret inferred from window
   *   - Scientific pitch: `"E4"`, `"Bb2"`           — specific octave; visible in pitch+8 mode
   *   - MIDI integer:     `"64"`, `"40"`            — specific octave via MIDI number
   */
  note?: string;
  scaleDegree?: string;
  label?: string;
  /**
   * Fret position for this note.
   *
   * Interpretation depends on the parent `HorizontalChordView` `frets` prop:
   *
   *   'relative' (default) — offset from `lowestFret`.
   *     fret=0  → the first visible fret (lowestFret)
   *     fret=1  → one fret higher
   *     fret=-1 → one fret lower (renders off-screen if below lowestFret)
   *     Use this for movable shapes; the numbers stay the same regardless of where on the neck you put the window.
   *
   *   'absolute' — actual neck fret number (0 = open/nut, 1 = 1st fret, …).
   *     Use this for open-position diagrams where the nut and specific fret numbers matter.
   *
   * If omitted and `note` or `scaleDegree` is given, the fret is inferred automatically
   * by finding the nearest occurrence within the visible window.
   */
  fret?: number;
};

export function Note(_: NoteProps): null { return null; }
// Stable displayName used for HMR-safe type checks (reference equality breaks on hot reload).
Note.displayName = 'HCV.Note';

export type StringProps = {
  tune: string;
  open?: boolean;
  children?: ReactNode;
};

function FretString(_: StringProps): null { return null; }
FretString.displayName = 'HCV.String';
export { FretString as String };

// HMR-safe helpers: compare by displayName so reference identity never matters.
const isNote      = (t: unknown): boolean => typeof t === 'function' && (t as { displayName?: string }).displayName === 'HCV.Note';
const isFretString = (t: unknown): boolean => typeof t === 'function' && (t as { displayName?: string }).displayName === 'HCV.String';

// ─── Internal row model ───────────────────────────────────────────────────────

type DotData = {
  fret:          number;
  notePc:        number;
  midi:          number | null;
  scaleDeg:      string | null;
  chordDeg:      string | null;
  noteName:      string;
  explicitLabel: string | null;
};

type RowData = {
  tune:     string;
  isOpen:   boolean;
  notePc:   number | null;
  midi:     number | null;
  scaleDeg: string | null;
  chordDeg: string | null;
  noteName: string | null;
  dots:     DotData[];
};

// ─── Standard guitar tuning ───────────────────────────────────────────────────

/** Open-string MIDI values for standard guitar tuning. Lowercase 'e' = high e (E4). */
const STANDARD_OPEN_MIDI: Record<string, number> = {
  'E': 40, 'A': 45, 'D': 50, 'G': 55, 'B': 59, 'e': 64,
};

const PLAY_BPM         = 88;
const PLAY_NOTE_BEATS  = 0.45;
const PLAY_GAP_BEATS   = 0.06;
const CHORD_BEATS      = 1.5;

// ─── Layout constants ─────────────────────────────────────────────────────────

const LABEL_W = 36;
const NUT_W   = 5;
const FRET_W  = 40;

const DOT_CLS =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold leading-none text-white';

// ─── Warp half-arrow SVG ──────────────────────────────────────────────────────

const WARP_H   = 6;   // arrow height in px — arctan(6/10) ≈ 31°
const WARP_W   = 10;  // width per repeat
const WARP_OVL = 4;   // overlap between repeats in px

type WarpHalfDir = 'right' | 'left';
type WarpHalf    = 'top'   | 'bottom';

/**
 * Solid filled triangle — one arm of a chevron.
 * half='top'    → tip at bottom-right; position with bottom:0 (extends above the border)
 * half='bottom' → tip at top-right;   position with top:0    (extends below the border)
 * dir mirrors horizontally for left-pointing chevron arms.
 */
function WarpHalfArrow({ half, dir, n }: { half: WarpHalf; dir: WarpHalfDir; n: number }) {
  const step   = WARP_W - WARP_OVL;
  const totalW = WARP_W + step * (n - 1);

  const polys = Array.from({ length: n }, (_, i) => {
    const pts = half === 'top'
      ? `0,0 ${WARP_W},${WARP_H} 0,${WARP_H}`          // upper arm of >
      : `${WARP_W},0 0,0 0,${WARP_H}`;                  // lower arm of >

    const offsetX = i * step;
    const shifted = pts.split(' ').map(p => {
      const [x, y] = p.split(',').map(Number);
      return `${(x ?? 0) + offsetX},${y}`;
    }).join(' ');

    if (dir === 'left') {
      return shifted.split(' ').map(p => {
        const [x, y] = p.split(',').map(Number);
        return `${totalW - (x ?? 0)},${y}`;
      }).join(' ');
    }
    return shifted;
  });

  return (
    <svg width={totalW} height={WARP_H} viewBox={`0 0 ${totalW} ${WARP_H}`} fill="none"
      className="block text-red-500 dark:text-red-400" aria-hidden>
      {polys.map((pts, i) => (
        <polygon key={i} points={pts} fill="currentColor" opacity={0.85} />
      ))}
    </svg>
  );
}

// ─── HorizontalChordView ─────────────────────────────────────────────────────

export type HorizontalChordViewProps = {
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
  const scaleData = scale        ? (SCALES[scale]                 ?? null) : null;
  const chordData = chordQuality ? (CHORD_QUALITIES[chordQuality] ?? null) : null;

  let tonicPc = tonic ? (parseNoteToPitchClass(tonic) ?? null) : null;
  if (tonicPc === null && (scaleData || chordData)) tonicPc = inferTonicPc(children);

  // ── Resolve window start and fret reference ──────────────────────────────
  // Priority: explicit lowestFret > explicit fretRef (centered) > fully auto.
  // In fully-auto mode a pre-scan finds the natural note positions, centers the
  // window around them, then picks the tonic's fret within that window as refFret.

  let windowStart: number;
  let refFret: number;

  if (lowestFret !== undefined) {
    // Caller gave an explicit window origin — respect it exactly.
    windowStart = lowestFret;
    refFret = fretRef ?? windowStart;
  } else if (frets === 'relative' && fretRef !== undefined) {
    // fretRef known → center window around it.
    windowStart = fretRef - Math.floor((numFrets - 1) / 2);
    refFret = fretRef;
  } else if (frets === 'relative') {
    // Fully automatic: scan children for natural fret positions and center.
    const naturalFrets = detectNaturalFrets(children, tonicPc);
    if (naturalFrets.length > 0) {
      const minF = Math.min(...naturalFrets);
      const maxF = Math.max(...naturalFrets);
      const center = Math.round((minF + maxF) / 2);
      const unclamped = center - Math.floor((numFrets - 1) / 2);
      windowStart = frets === 'absolute' ? Math.max(0, unclamped) : unclamped;
    } else {
      windowStart = 0;
    }
    // Auto-detect refFret: find the tonic's fret within the window.
    if (tonicPc !== null) {
      let best: number | null = null;
      Children.forEach(children, (child) => {
        if (!isValidElement(child) || !isFretString(child.type)) return;
        const { tune } = child.props as StringProps;
        const openPc = parseNoteToPitchClass(tune);
        if (openPc === null) return;
        const base = ((tonicPc - openPc) % 12 + 12) % 12;
        for (let oct = 0; oct <= 5; oct++) {
          const f = base + oct * 12;
          if (f >= windowStart && f < windowStart + numFrets) {
            if (best === null || f < best) best = f;
          }
        }
      });
      refFret = best ?? 0;
    } else {
      refFret = 0;
    }
  } else {
    // Absolute mode — window starts at 0 (nut).
    windowStart = 0;
    refFret = fretRef ?? 0;
  }

  // Available label modes — pitch & interval always present; degree modes when context is provided.
  // Both scaleDegree and chordDegree can be available simultaneously.
  const availableModes: LabelMode[] = ['pitch', 'pitchOct', 'interval'];
  if (chordData) availableModes.unshift('chord');
  if (scaleData) availableModes.unshift('scale');

  const defaultMode: LabelMode = scaleData ? 'scale' : chordData ? 'chord' : 'pitch';

  const defaultColorMode: ColorBy = scaleData ? 'scale' : chordData ? 'chord' : 'pitch';

  const [labelMode, setLabelMode] = useState<LabelMode>(defaultMode);
  const [colorMode, setColorMode] = useState<ColorBy>(color ?? defaultColorMode);
  const [playingRows, setPlayingRows] = useState<ReadonlySet<number>>(new Set());
  const playGenRef   = useRef(0);
  const cancelPlayRef = useRef<(() => void) | null>(null);
  const { ready: guitarReady } = useGuitarAudio();

  const midiMap = openStringMidis ?? STANDARD_OPEN_MIDI;

  // ── Build row data ────────────────────────────────────────────────────────

  const rows: RowData[] = [];

  Children.forEach(children, (child) => {
    if (!isValidElement(child) || !isFretString(child.type)) return;
    const { tune, open = false, children: sc } = child.props as StringProps;
    const openPc = parseNoteToPitchClass(tune) ?? 0;

    // Helper: compute both scale and chord degrees for a resolved notePc.
    const bothDegrees = (notePc: number, explicitScaleDeg?: string): { scaleDeg: string|null; chordDeg: string|null } => ({
      scaleDeg: explicitScaleDeg
        ?? (scaleData && tonicPc !== null ? degreeFromPc(notePc, tonicPc, scaleData) : null),
      chordDeg: chordData && tonicPc !== null ? degreeFromPc(notePc, tonicPc, chordData) : null,
    });

    if (open) {
      const { scaleDeg, chordDeg } = bothDegrees(openPc);
      rows.push({ tune, isOpen: true, notePc: openPc, midi: midiMap[tune] ?? null, scaleDeg, chordDeg, noteName: PITCH_CLASS_NAMES[openPc] ?? tune, dots: [] });
      return;
    }

    const dots: DotData[] = [];
    Children.forEach(sc, (nc) => {
      if (!isValidElement(nc) || !isNote(nc.type)) return;
      const p = nc.props as NoteProps;

      let resolved: { notePc: number; noteName: string } | null = null;

      if (p.scaleDegree && tonicPc !== null) {
        const r = resolveFromDegree(p.scaleDegree, tonicPc);
        resolved = { notePc: r.notePc, noteName: r.noteName };
      } else if (p.scaleDegree) {
        // Degree known but no tonic — derive notePc from note or fret if available
        let notePc: number | null = null;
        if (p.note) notePc = parseNoteToPitchClass(p.note);
        else if (p.fret !== undefined) {
          const absFret = p.fret + (frets === 'relative' ? refFret : 0);
          notePc = (openPc + absFret) % 12;
        }
        resolved = { notePc: notePc ?? 0, noteName: notePc !== null ? (PITCH_CLASS_NAMES[notePc] ?? '?') : '?' };
      } else if (p.note) {
        const pc = parseNoteToPitchClass(p.note) ?? 0;
        resolved = { notePc: pc, noteName: PITCH_CLASS_NAMES[pc] ?? p.note };
      } else if (p.fret !== undefined) {
        const absFret = p.fret + (frets === 'relative' ? refFret : 0);
        const pc = (openPc + absFret) % 12;
        resolved = { notePc: pc, noteName: PITCH_CLASS_NAMES[pc] ?? '?' };
      }

      if (!resolved) return;

      // Resolve absolute fret: explicit fret adjusted for relative mode, or auto-inferred.
      const absoluteFret = p.fret !== undefined
        ? p.fret + (frets === 'relative' ? refFret : 0)
        : fretInWindow(resolved.notePc, openPc, windowStart, numFrets);
      if (absoluteFret === null) return;
      const fret = absoluteFret;

      const { scaleDeg, chordDeg } = bothDegrees(resolved.notePc, p.scaleDegree);
      const openMidi = midiMap[tune];
      const dotMidi = openMidi !== undefined ? openMidi + fret : null;
      dots.push({ fret, notePc: resolved.notePc, midi: dotMidi, scaleDeg, chordDeg, noteName: resolved.noteName, explicitLabel: p.label ?? null });
    });

    const primary = dots[0] ?? null;
    rows.push({
      tune, isOpen: false,
      notePc:   primary?.notePc   ?? null,
      midi:     primary?.midi     ?? null,
      scaleDeg: primary?.scaleDeg ?? null,
      chordDeg: primary?.chordDeg ?? null,
      noteName: primary?.noteName ?? null,
      dots,
    });
  });

  // ── String-pair warp indicators ──────────────────────────────────────────
  // For each adjacent row pair (treble → bass), compute the interval in semitones.
  // Warp = deviation from a perfect 4th (5 semitones); 0 = standard, non-zero = warped.
  // e.g. G–B: 4 st → warp −1 (major 3rd, 1 narrower than P4)
  //      drop D low string: D–A = 7 st → warp +2 (perfect 5th, 2 wider than P4)

  const rowWarps = rows.slice(0, -1).map((upper, i) => {
    const lower = rows[i + 1]!;
    const upperMidi = midiMap[upper.tune];
    const lowerMidi = midiMap[lower.tune];
    if (upperMidi === undefined || lowerMidi === undefined) return null;
    const semitones = upperMidi - lowerMidi;   // ascending interval (bass→treble)
    return { semitones, warp: semitones - 5 };
  });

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

  // ── MIDI playback ─────────────────────────────────────────────────────────

  const playableRows: Array<{ midi: number; rowIndex: number }> = [];
  if (play) {
    rows.forEach((row, ri) => {
      const openMidi = midiMap[row.tune];
      if (openMidi === undefined) return;
      const midi = row.isOpen
        ? openMidi
        : row.dots[0] !== undefined
          ? openMidi + row.dots[0].fret
          : null;
      if (midi !== null) playableRows.push({ midi, rowIndex: ri });
    });
  }

  type PlaySeq = Array<{ midi: number; beats: number } | { midis: number[]; beats: number }>;
  const playSequence: PlaySeq | null = (play && playableRows.length > 0)
    ? play === 'chord'
      ? [{ midis: playableRows.map(r => r.midi), beats: CHORD_BEATS }]
      : [...playableRows].reverse().map(r => ({ midi: r.midi, beats: PLAY_NOTE_BEATS }))
    : null;

  // Keep a ref to latest values so handlePlay doesn't need to be recreated on every render.
  const playStateRef = useRef({ playableRows, playSequence, play });
  playStateRef.current = { playableRows, playSequence, play };

  const canPlay = play !== undefined && guitarReady && playSequence !== null && canPlayGuitarPhrase(playSequence);

  const handlePlay = useCallback(() => {
    const { playSequence: seq, playableRows: prows, play: mode } = playStateRef.current;
    if (!seq || !canPlayGuitarPhrase(seq)) return;
    cancelPlayRef.current?.();
    cancelPlayRef.current = null;
    const gen = ++playGenRef.current;
    setPlayingRows(new Set());

    // For arpeggio: rows are treble→bass in `prows`, playback is bass→treble (reversed).
    const arpeggioRowIndices = mode === 'arpeggio'
      ? [...prows].reverse().map(r => r.rowIndex)
      : null;
    const chordRowSet = mode === 'chord'
      ? new Set(prows.map(r => r.rowIndex))
      : null;

    cancelPlayRef.current = playGuitarPhrase({
      bpm: PLAY_BPM,
      sequence: seq,
      gapBeats: PLAY_GAP_BEATS,
      highlight: {
        onAttack: ({ soundIndex }) => {
          if (playGenRef.current !== gen) return;
          if (arpeggioRowIndices) {
            setPlayingRows(new Set([arpeggioRowIndices[soundIndex] ?? -1]));
          } else if (chordRowSet) {
            setPlayingRows(chordRowSet);
          }
        },
        onRelease: () => {
          if (playGenRef.current !== gen) return;
          setPlayingRows(new Set());
        },
      },
    });
  }, []);

  useEffect(() => {
    return () => {
      playGenRef.current += 1;
      cancelPlayRef.current?.();
      cancelPlayRef.current = null;
    };
  }, []);

  // ── Derived layout ────────────────────────────────────────────────────────

  const hasOpenStrings = rows.some(r => r.isOpen);
  // Show the solid nut bar when the window starts at the nut (absolute fret 0),
  // regardless of whether any string is marked open.
  const showNut = windowStart === 0 && frets === 'absolute';
  const cols = Array.from({ length: numFrets }, (_, i) => windowStart + i);
  const nc   = cols.length;

  const nutCellCls = showNut
    ? 'p-0 bg-gray-600 dark:bg-gray-300'
    : 'box-border border-r border-dashed border-gray-400 p-0 dark:border-gray-500';

  // ── Render ────────────────────────────────────────────────────────────────

  const colorModes: ColorBy[] = ['pitch', 'interval', 'none'];
  if (chordData) colorModes.unshift('chord');
  if (scaleData) colorModes.unshift('scale');

  const COLOR_LABEL: Record<ColorBy, string> = {
    scale: 'scale', chord: 'chord', pitch: 'pitch', interval: 'interval', none: 'none',
  };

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

              // Warp below this row (shown as bottom-border + top-half arrows at bottom of this row)
              const warpBelow  = showWarps && ri < rows.length - 1 ? (rowWarps[ri]      ?? null) : null;
              const hasWarpB   = warpBelow !== null && warpBelow.warp !== 0;
              const warpBN     = hasWarpB ? Math.abs(warpBelow!.warp) : 0;

              // Warp above this row (shown as bottom-half arrows at top of this row)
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
