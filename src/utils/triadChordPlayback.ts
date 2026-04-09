import type { ChordDiagramChord } from '../types/chordDiagram';
import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
} from '../audio/electricGuitar';

/** Open-string MIDI, low E (idx 0) through high e (5), standard tuning. */
export const STANDARD_6_OPEN_MIDI_LOW_TO_HIGH: readonly number[] = [
  40, 45, 50, 55, 59, 64,
];

const PREFERRED_MEAN_MIDI = 64; // ~E4 when parallel shift is required

export type TriadPlaybackStep = { stringIdx: number; midi: number };

type StringMidi = { stringIdx: number; rawMidi: number };

function bestParallelShift(raw: readonly number[]): number[] | null {
  const lo = ELECTRIC_GUITAR_LOW_MIDI;
  const hi = ELECTRIC_GUITAR_HIGH_MIDI;
  if (raw.every((m) => m >= lo && m <= hi)) return [...raw];

  let best: number[] | null = null;
  let bestScore = Infinity;
  for (let k = -5; k <= 5; k++) {
    const shifted = raw.map((m) => m + 12 * k);
    if (!shifted.every((m) => m >= lo && m <= hi)) continue;
    const mean = shifted.reduce((a, b) => a + b, 0) / shifted.length;
    const score = Math.abs(mean - PREFERRED_MEAN_MIDI);
    if (score < bestScore) {
      bestScore = score;
      best = shifted;
    }
  }
  return best;
}

/**
 * Sounded strings in **physical order**: low string index first (bass → treble),
 * e.g. A(1) → D(2) → G(3) on the Triads page.
 */
function collectSoundedStringsRaw(chord: ChordDiagramChord): StringMidi[] | null {
  const { frets, displayStrings } = chord;
  const indices =
    displayStrings != null && displayStrings.length > 0
      ? [...displayStrings].sort((a, b) => a - b)
      : ([0, 1, 2, 3, 4, 5] as number[]);
  const out: StringMidi[] = [];
  for (const strIdx of indices) {
    const f = frets[strIdx];
    if (f === 'x') continue;
    if (typeof f !== 'number' || f < 0) continue;
    const open = STANDARD_6_OPEN_MIDI_LOW_TO_HIGH[strIdx];
    if (open === undefined) continue;
    out.push({ stringIdx: strIdx, rawMidi: open + f });
  }
  return out.length > 0 ? out : null;
}

function applyParallelShiftToStrings(items: StringMidi[]): TriadPlaybackStep[] | null {
  const raw = items.map((i) => i.rawMidi);
  const shifted = bestParallelShift(raw);
  if (shifted == null) return null;
  return items.map((it, i) => ({ stringIdx: it.stringIdx, midi: shifted[i]! }));
}

/**
 * Playback steps bass → treble (ascending string index among voiced strings).
 */
export function triadPlaybackStepsLowStringFirst(
  chord: ChordDiagramChord,
): TriadPlaybackStep[] | null {
  const items = collectSoundedStringsRaw(chord);
  if (items == null) return null;
  return applyParallelShiftToStrings(items);
}

/**
 * MIDI values for a chord (order not significant).
 */
export function triadPlaybackMidis(chord: ChordDiagramChord): number[] | null {
  const steps = triadPlaybackStepsLowStringFirst(chord);
  return steps?.map((s) => s.midi) ?? null;
}

/** @deprecated use {@link triadPlaybackMidis} — order of iteration changed to low-string-first internally */
export function triadVoicingMidisRaw(chord: ChordDiagramChord): number[] | null {
  const steps = collectSoundedStringsRaw(chord);
  if (steps == null) return null;
  return steps.map((s) => s.rawMidi);
}
