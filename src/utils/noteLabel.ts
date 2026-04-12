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

/** Matches `midiToNoteLabel` in `melodicMotif` — scientific pitch, e.g. `E3`, `Bb4`. */
export function midiToScientificNote(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = PITCH_CLASS_NAMES[pc];
  if (name === undefined) return '?';
  return `${name}${octave}`;
}

const LETTER_PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

function normalizeNoteInput(input: string): string {
  return input
    .trim()
    .replace(/\u266f/g, '#')
    .replace(/\u266d|\u266e/g, (ch) => (ch === '\u266d' ? 'b' : ''));
}

/** Letter name + optional `#` / `b` → pitch class 0–11, or null if invalid. */
function letterAccidentalToPitchClass(letter: string, accidental: string): number | null {
  const L = letter.toUpperCase();
  if (LETTER_PC[L] === undefined) return null;
  let pc = LETTER_PC[L]!;
  const acc = accidental ?? '';
  if (acc === '#' || acc === '♯') pc += 1;
  else if (acc === 'b' || acc === '♭') pc -= 1;
  else if (acc !== '') return null;
  return ((pc % 12) + 12) % 12;
}

/**
 * Parse a note as pitch class only. Accepts `E`, `Eb`, `F#`, or scientific `E3` / `Bb4` (octave is ignored for the pitch class).
 */
export function parseNoteToPitchClass(input: string): number | null {
  const s = normalizeNoteInput(input);
  if (!s) return null;
  const sci = s.match(/^([A-Ga-g])([#b]?)(\d+)$/);
  if (sci) {
    const midi = parseScientificNoteToMidi(s);
    return midi == null ? null : ((midi % 12) + 12) % 12;
  }
  const m = s.match(/^([A-Ga-g])([#b]?)$/);
  if (!m) return null;
  return letterAccidentalToPitchClass(m[1]!, m[2] ?? '');
}

/**
 * Parse scientific pitch like `Eb4`, `F#3`, `B♭2` → MIDI (C4 = 60).
 * Returns null if the string is not a single note + octave.
 */
export function parseScientificNoteToMidi(input: string): number | null {
  const s = normalizeNoteInput(input);
  const m = s.match(/^([A-Ga-g])([#b]?)(\d+)$/);
  if (!m) return null;
  const letter = m[1]!;
  const acc = m[2] ?? '';
  const octave = Number.parseInt(m[3]!, 10);
  if (!Number.isFinite(octave)) return null;
  const pc = letterAccidentalToPitchClass(letter, acc);
  if (pc === null) return null;
  return (octave + 1) * 12 + pc;
}
