/**
 * Electric-guitar playback through `playGuitarPhrase`: tempo (`bpm`) plus a Lily string or `{ midi, beats }[]`
 * (quarter-note beats at that tempo). For a one-off pitch with duration in **seconds**, use `bpm: 60`
 * so each beat lasts one second (`beats: 0.5` → half a second).
 *
 * Range checks live here; MIDI bounds for scales/UI live on `electricGuitar`.
 */

import { now } from 'tone';
import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
  isElectricGuitarReady,
  playMidiNote,
} from './electricGuitar';
import {
  parseLilyPondishFragment,
  parseLilyPondishFragmentAsWritten,
  type LilyRhythmEvent,
} from './lilyPondish';
import type { MotifNote } from './melodicMotif';

export type GuitarPhraseSequence = string | readonly MotifNote[];

export type PlayGuitarPhraseOptions = {
  /** Quarter-note tempo (metronome BPM in 4/4). At 60 BPM, `beats` numerically equals duration in seconds. */
  bpm: number;
  /** LilyPond-ish fragment (whitespace-separated tokens) or explicit MIDI sequence. */
  sequence: GuitarPhraseSequence;
  /** Absolute start time on Tone’s clock (seconds); default: now. */
  startTime?: number;
  /** Silence after each event, in quarter-note units (default 0.08). */
  gapBeats?: number;
};

/**
 * `true` when every note in `sequence` lies within the sampled guitar MIDI range
 * (see `ELECTRIC_GUITAR_LOW_MIDI` / `ELECTRIC_GUITAR_HIGH_MIDI` in `electricGuitar`).
 * Rests and LilyPond `r` tokens are ignored. Invalid Lily fragments yield `false`.
 */
export function isPhraseWithinGuitarRange(sequence: GuitarPhraseSequence): boolean {
  try {
    if (typeof sequence === 'string') {
      return parseLilyPondishFragmentAsWritten(sequence).every(
        (e) =>
          e.midi == null ||
          (e.midi >= ELECTRIC_GUITAR_LOW_MIDI && e.midi <= ELECTRIC_GUITAR_HIGH_MIDI),
      );
    }
    return sequence.every(
      (n) => n.midi >= ELECTRIC_GUITAR_LOW_MIDI && n.midi <= ELECTRIC_GUITAR_HIGH_MIDI,
    );
  } catch {
    return false;
  }
}

/**
 * No argument: `true` when the electric-guitar sampler has loaded (user enabled audio).
 *
 * With `sequence`: same as above, and every note is within the guitar sample range
 * (e.g. a piece calling for E1 returns `false` when samples only cover E2–E5).
 */
export function canPlayGuitarPhrase(): boolean;
export function canPlayGuitarPhrase(sequence: GuitarPhraseSequence): boolean;
export function canPlayGuitarPhrase(sequence?: GuitarPhraseSequence): boolean {
  if (sequence === undefined) {
    return isElectricGuitarReady();
  }
  return isElectricGuitarReady() && isPhraseWithinGuitarRange(sequence);
}

function normalizeToEvents(sequence: GuitarPhraseSequence): LilyRhythmEvent[] {
  if (typeof sequence === 'string') {
    return parseLilyPondishFragment(sequence);
  }
  return sequence.map((n) => ({
    beats: n.beats,
    midi:
      n.midi < ELECTRIC_GUITAR_LOW_MIDI || n.midi > ELECTRIC_GUITAR_HIGH_MIDI ? null : n.midi,
  }));
}

/**
 * Schedule notes in order: each entry uses `beats` as length in quarter-note units
 * at `bpm`; `midi === null` advances time only (rest or out-of-range).
 */
export function playGuitarPhrase(options: PlayGuitarPhraseOptions): void {
  if (!isElectricGuitarReady()) return;
  const { bpm, sequence, startTime, gapBeats = 0.08 } = options;
  const events = normalizeToEvents(sequence);
  const secPerQuarter = 60 / bpm;
  const gapSec = gapBeats * secPerQuarter;
  let t = startTime ?? now();

  for (const ev of events) {
    if (ev.midi != null) {
      const durSec = ev.beats * secPerQuarter;
      playMidiNote(ev.midi, durSec, t);
      t += durSec + gapSec;
    } else {
      t += ev.beats * secPerQuarter + gapSec;
    }
  }
}
