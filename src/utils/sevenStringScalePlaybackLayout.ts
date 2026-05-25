import {
  SEVEN_STRING_OPEN_MIDI_HIGH_TO_LOW,
  SEVEN_STRING_OPEN_PC_HIGH_TO_LOW,
} from './sevenStringTuning';

const NUM_STRINGS = 7;

/** HCV-compatible tune names for a 7-string guitar (high→low). Lowercase avoids key collisions (e vs E, b vs B). */
export const SEVEN_STRING_HCV_TUNES = ['e', 'B', 'G', 'D', 'A', 'E', 'b'] as const;

/** Open-string MIDI values keyed by HCV tune name. */
export const SEVEN_STRING_HCV_MIDI_MAP: Record<string, number> = {
  e: 64, B: 59, G: 55, D: 50, A: 45, E: 40, b: 35,
};

/**
 * One scale-dot cell that matches `midi`, for arpeggio / playback UI.
 * When the same MIDI exists in several places (unisons), picks lowest fret then top string (smallest index).
 * Returns a dotKey in HCV format: "${tune}:${fret}".
 */
export function primaryScaleDotKeyForMidi(
  midi: number,
  tonicPitchClass: number,
  intervals: readonly number[],
  maxFret: number,
): string | null {
  const intervalSet = new Set(intervals);
  const tonic = ((tonicPitchClass % 12) + 12) % 12;
  let best: { s: number; fret: number } | null = null;
  for (let s = 0; s < NUM_STRINGS; s++) {
    const openPc = SEVEN_STRING_OPEN_PC_HIGH_TO_LOW[s]!;
    const openMidi = SEVEN_STRING_OPEN_MIDI_HIGH_TO_LOW[s]!;
    for (let fret = 0; fret <= maxFret; fret++) {
      if (openMidi + fret !== midi) continue;
      const rel = (openPc + fret - tonic + 12) % 12;
      if (!intervalSet.has(rel)) continue;
      if (
        best === null ||
        fret < best.fret ||
        (fret === best.fret && s < best.s)
      ) {
        best = { s, fret };
      }
    }
  }
  if (best == null) return null;
  const tune = SEVEN_STRING_HCV_TUNES[best.s];
  return tune != null ? `${tune}:${best.fret}` : null;
}
