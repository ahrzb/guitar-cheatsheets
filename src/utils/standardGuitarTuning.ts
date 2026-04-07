/**
 * Standard six-string tuning references used across neck diagrams and A·D·G voicing math.
 */

/** Pitch classes at open strings, low E = index 0 through high e = index 5. */
export const STANDARD_6_OPEN_PC_LOW_TO_HIGH: readonly number[] = [4, 9, 2, 7, 11, 4];

/**
 * Semitone offset from open A (string index 1) to the same-fret pitch on each string index 0..5.
 * Matches ChordDiagram / ShapeFilterFretboard layout.
 */
export const STR_OFFSET_SEMITONES_FROM_A: readonly number[] = [-5, 0, 5, 10, 14, 19];

/**
 * Linear semitone distance from open A for ADG triad voicing (`voicingADG`): A=0, D=5, G=10.
 */
export const ADG_SEMITONE_OFFSET_FROM_OPEN_A = Object.freeze({
  A: 0,
  D: 5,
  G: 10,
} as const);
