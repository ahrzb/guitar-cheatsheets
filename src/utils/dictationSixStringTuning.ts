/**
 * Standard six-string tuning for dictation UI: **high to low** as drawn top → bottom.
 * String 1 = high e (top), string 6 = low E (bottom).
 */
export const DICTATION_OPEN_STRING_MIDI_HIGH_TO_LOW: readonly number[] = [64, 59, 55, 50, 45, 40];

export const DICTATION_STRING_NAMES_HIGH_TO_LOW: readonly string[] = ['e', 'B', 'G', 'D', 'A', 'E'];

export type FretboardAnswerEntry = {
  /** 1 = high e (top) … 6 = low E (bottom) */
  stringNum: number;
  fret: number;
  midi: number;
};

export function midiForStringFretHighToLow(stringIndexHighFirst: number, fret: number): number {
  const open = DICTATION_OPEN_STRING_MIDI_HIGH_TO_LOW[stringIndexHighFirst];
  if (open === undefined) return 0;
  return open + fret;
}
