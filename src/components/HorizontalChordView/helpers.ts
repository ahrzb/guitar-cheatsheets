import { DEGREE_SEMITONES, DEGREE_HEX } from '../../utils/musicDegrees';
import { PITCH_CLASS_NAMES, parseNoteToPitchClass } from '../../utils/noteLabel';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const FALLBACK_FILL = '#6b7280';

/** Semitone offset → degree label, used to map intervals to DEGREE_HEX colors. */
export const INTERVAL_DEGREE: Record<number, string> = {
  0: '1',  1: 'b2', 2: '2',  3: 'b3', 4: '3',
  5: '4',  6: 'b5', 7: '5',  8: 'b6', 9: '6',
  10: 'b7', 11: '7',
};

export type IntervalTable = { intervals: readonly number[]; degrees: readonly string[] };

export function degreeToFill(degree: string | null): string {
  return degree ? ((DEGREE_HEX as Record<string, string>)[degree] ?? FALLBACK_FILL) : FALLBACK_FILL;
}

export function degreeFromPc(notePc: number, tonicPc: number, table: IntervalTable): string | null {
  const interval = ((notePc - tonicPc) % 12 + 12) % 12;
  const idx = table.intervals.indexOf(interval);
  return idx >= 0 ? (table.degrees[idx] ?? null) : null;
}

export type ResolvedNote = { notePc: number; noteName: string; degree: string | null; fill: string };

export function resolveFromDegree(degree: string, tonicPc: number): ResolvedNote {
  const st = (DEGREE_SEMITONES as Record<string, number>)[degree] ?? 0;
  const notePc = (tonicPc + st) % 12;
  return { notePc, noteName: PITCH_CLASS_NAMES[notePc] ?? '?', degree, fill: degreeToFill(degree) };
}

export function resolveFromNoteName(name: string, tonicPc: number | null, table: IntervalTable | null): ResolvedNote {
  const notePc = parseNoteToPitchClass(name) ?? 0;
  const degree = (tonicPc !== null && table) ? degreeFromPc(notePc, tonicPc, table) : null;
  return { notePc, noteName: PITCH_CLASS_NAMES[notePc] ?? name, degree, fill: degreeToFill(degree) };
}

export function resolveFromPc(notePc: number, tonicPc: number | null, table: IntervalTable | null): ResolvedNote {
  const degree = (tonicPc !== null && table) ? degreeFromPc(notePc, tonicPc, table) : null;
  return { notePc, noteName: PITCH_CLASS_NAMES[notePc] ?? '?', degree, fill: degreeToFill(degree) };
}

export function fretInWindow(notePc: number, openPc: number, lo: number, n: number): number | null {
  const base = ((notePc - openPc) % 12 + 12) % 12;
  for (let oct = 0; oct <= 5; oct++) {
    const f = base + oct * 12;
    if (f >= lo && f < lo + n) return f;
  }
  return null;
}
