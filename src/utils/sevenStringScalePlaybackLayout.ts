import {
  SEVEN_STRING_OPEN_MIDI_HIGH_TO_LOW,
  SEVEN_STRING_OPEN_PC_HIGH_TO_LOW,
} from './sevenStringTuning';

const NUM_STRINGS = 7;

/**
 * One scale-dot cell that matches `midi`, for arpeggio / playback UI.
 * When the same MIDI exists in several places (unisons), picks lowest fret then top string (smallest index).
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
  return best != null ? `${best.s}-${best.fret}` : null;
}
