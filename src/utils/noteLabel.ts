import { DEGREE_SEMITONES } from './musicDegrees';

/** Pitch-class → common guitar-friendly name (C = 0). */
export const PITCH_CLASS_NAMES = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

export const ROOT_NOTE_OPTIONS = PITCH_CLASS_NAMES.map((label, value) => ({
  value,
  label,
}));

export function noteNameForDegree(rootPc: number, degreeSymbol: string): string | null {
  const st = DEGREE_SEMITONES[degreeSymbol];
  if (st === undefined) return null;
  return PITCH_CLASS_NAMES[(rootPc + st) % 12]!;
}
