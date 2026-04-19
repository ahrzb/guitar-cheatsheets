import { Children, isValidElement, type ReactNode } from 'react';
import { DEGREE_SEMITONES } from '../../utils/musicDegrees';
import { PITCH_CLASS_NAMES, parseNoteToPitchClass } from '../../utils/noteLabel';
import { SCALES, CHORD_QUALITIES, STANDARD_OPEN_MIDI } from './musicData';
import { degreeFromPc, resolveFromDegree, fretInWindow, type IntervalTable } from './helpers';
import { isNote, isFretString, type NoteProps, type StringProps } from './descriptors';

// ─── Internal row model ───────────────────────────────────────────────────────

export type DotData = {
  fret:          number;
  notePc:        number;
  midi:          number | null;
  scaleDeg:      string | null;
  chordDeg:      string | null;
  noteName:      string;
  explicitLabel: string | null;
  /** Stable position key: "${tune}:${fret}". Used for per-dot playback highlighting. */
  dotKey:        string;
  /** Render as a secondary ghost dot (dashed outline, no fill). */
  secondary:     boolean;
  /** Highlight ring — driven externally or by internal playback. */
  highlight:     boolean;
  /** Step index for play="custom" sequences. null = not part of the sequence. */
  playSeq:       number | null;
};

export type RowData = {
  tune:     string;
  isOpen:   boolean;
  notePc:   number | null;
  midi:     number | null;
  scaleDeg: string | null;
  chordDeg: string | null;
  noteName: string | null;
  dots:     DotData[];
};

// ─── Auto-center helpers ──────────────────────────────────────────────────────

/**
 * Scan children to find the "natural" absolute fret of every notated note,
 * searching from fret 0 within the first 12 frets (first octave on each string).
 * Used for auto-centering the window before the main row build.
 */
export function detectNaturalFrets(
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

export function inferTonicPc(children: ReactNode): number | null {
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

// ─── buildChordRows ───────────────────────────────────────────────────────────

export type BuildChordRowsProps = {
  tonic?:           string;
  scale?:           string;
  chordQuality?:    string;
  frets?:           'absolute' | 'relative';
  fretRef?:         number;
  lowestFret?:      number;
  numFrets?:        number;
  openStringMidis?: Record<string, number>;
  showWarps?:       boolean;
  children:         ReactNode;
};

export type ChordRowsResult = {
  tonicPc:     number | null;
  scaleData:   IntervalTable | null;
  chordData:   IntervalTable | null;
  windowStart: number;
  refFret:     number;
  midiMap:     Record<string, number>;
  rows:        RowData[];
  rowWarps:    Array<{ semitones: number; warp: number } | null>;
};

export function buildChordRows({
  tonic,
  scale,
  chordQuality,
  frets     = 'relative',
  fretRef,
  lowestFret,
  numFrets  = 5,
  openStringMidis,
  children,
}: BuildChordRowsProps): ChordRowsResult {
  const scaleData = scale        ? (SCALES[scale]                 ?? null) : null;
  const chordData = chordQuality ? (CHORD_QUALITIES[chordQuality] ?? null) : null;

  let tonicPc = tonic ? (parseNoteToPitchClass(tonic) ?? null) : null;
  if (tonicPc === null && (scaleData || chordData)) tonicPc = inferTonicPc(children);

  const midiMap = openStringMidis ?? STANDARD_OPEN_MIDI;

  // ── Resolve window start and fret reference ──────────────────────────────
  let windowStart: number;
  let refFret: number;

  if (lowestFret !== undefined) {
    windowStart = lowestFret;
    refFret = fretRef ?? windowStart;
  } else if (frets === 'relative' && fretRef !== undefined) {
    windowStart = fretRef - Math.floor((numFrets - 1) / 2);
    refFret = fretRef;
  } else if (frets === 'relative') {
    const naturalFrets = detectNaturalFrets(children, tonicPc);
    if (naturalFrets.length > 0) {
      const minF = Math.min(...naturalFrets);
      const maxF = Math.max(...naturalFrets);
      const center = Math.round((minF + maxF) / 2);
      const unclamped = center - Math.floor((numFrets - 1) / 2);
      windowStart = unclamped;
    } else {
      windowStart = 0;
    }
    if (tonicPc !== null) {
      let best: number | null = null;
      Children.forEach(children, (child) => {
        if (!isValidElement(child) || !isFretString(child.type)) return;
        const { tune } = child.props as StringProps;
        const openPc = parseNoteToPitchClass(tune);
        if (openPc === null) return;
        const base = ((tonicPc! - openPc) % 12 + 12) % 12;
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
    windowStart = 0;
    refFret = fretRef ?? 0;
  }

  // ── Build row data ────────────────────────────────────────────────────────

  const rows: RowData[] = [];

  Children.forEach(children, (child) => {
    if (!isValidElement(child) || !isFretString(child.type)) return;
    const { tune, open = false, children: sc } = child.props as StringProps;
    const openPc = parseNoteToPitchClass(tune) ?? 0;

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

      const absoluteFret = p.fret !== undefined
        ? p.fret + (frets === 'relative' ? refFret : 0)
        : fretInWindow(resolved.notePc, openPc, windowStart, numFrets);
      if (absoluteFret === null) return;
      const fret = absoluteFret;

      const { scaleDeg, chordDeg } = bothDegrees(resolved.notePc, p.scaleDegree);
      const openMidi = midiMap[tune];
      const dotMidi = openMidi !== undefined ? openMidi + fret : null;
      dots.push({
        fret, notePc: resolved.notePc, midi: dotMidi,
        scaleDeg, chordDeg, noteName: resolved.noteName,
        explicitLabel: p.label ?? null,
        dotKey: `${tune}:${fret}`,
        secondary: p.secondary ?? false,
        highlight: p.highlight ?? false,
        playSeq:   p.playSeq   ?? null,
      });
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
  const rowWarps = rows.slice(0, -1).map((upper, i) => {
    const lower = rows[i + 1]!;
    const upperMidi = midiMap[upper.tune];
    const lowerMidi = midiMap[lower.tune];
    if (upperMidi === undefined || lowerMidi === undefined) return null;
    const semitones = upperMidi - lowerMidi;
    return { semitones, warp: semitones - 5 };
  });

  return { tonicPc, scaleData, chordData, windowStart, refFret, midiMap, rows, rowWarps };
}
