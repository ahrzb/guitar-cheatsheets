/**
 * Seven-string standard tuning (high → low as drawn top → bottom in the diagram).
 * Pitch classes only (octave-independent); string 7 is the low B.
 */
export const SEVEN_STRING_OPEN_PC_HIGH_TO_LOW: readonly number[] = [4, 11, 7, 2, 9, 4, 11];

/** MIDI at fret 0 for each string (same order as above): E4 … B1. */
export const SEVEN_STRING_OPEN_MIDI_HIGH_TO_LOW: readonly number[] = [64, 59, 55, 50, 45, 40, 35];

/** one-letter labels at the nut */
export const SEVEN_STRING_NAMES_HIGH_TO_LOW: readonly string[] = ['E', 'B', 'G', 'D', 'A', 'E', 'B'];
