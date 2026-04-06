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
];

export const ROOT_NOTE_OPTIONS = PITCH_CLASS_NAMES.map((label, value) => ({
  value,
  label,
}));

/**
 * @param {number} rootPc 0–11 = pitch class of scale degree 1
 * @param {string} degreeSymbol e.g. "b3", "1", "#4"
 * @returns {string | null} note name, or null if symbol unknown
 */
export function noteNameForDegree(rootPc, degreeSymbol) {
  const st = DEGREE_SEMITONES[degreeSymbol];
  if (st === undefined) return null;
  return PITCH_CLASS_NAMES[(rootPc + st) % 12];
}
