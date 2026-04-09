/**
 * Electric-guitar playback through `playGuitarPhrase`: tempo (`bpm`) plus a Lily string or explicit rows
 * `{ midi, beats }[]` / `{ midis, beats }[]`. Lily **chords** use angle brackets: `<c' e' g'>4`.
 * Quarter-note beats at `bpm`. For duration in **seconds**, use `bpm: 60` so `beats` matches seconds.
 *
 * Range checks live here; MIDI bounds for scales/UI live on `electricGuitar`.
 */

import { now } from 'tone';
import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
  isElectricGuitarReady,
  playMidiNote,
  unlockAudioContextSync,
} from './electricGuitar';
import {
  parseLilyPondishFragment,
  parseLilyPondishFragmentAsWritten,
  type LilyRhythmEvent,
} from './lilyPondish';
import type { MotifNote } from './melodicMotif';

/** One step: single pitch (`MotifNote`) or simultaneous chord tones. */
export type GuitarPhraseNote = MotifNote | { beats: number; midis: readonly number[] };

export type GuitarPhraseSequence = string | readonly GuitarPhraseNote[];

export type PlayGuitarPhraseOptions = {
  /** Quarter-note tempo (metronome BPM in 4/4). At 60 BPM, `beats` numerically equals duration in seconds. */
  bpm: number;
  /** Lily fragment, or `{ midi, beats }` / `{ midis, beats }` rows. */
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
          e.midis.length === 0 ||
          e.midis.every(
            (m) => m >= ELECTRIC_GUITAR_LOW_MIDI && m <= ELECTRIC_GUITAR_HIGH_MIDI,
          ),
      );
    }
    return sequence.every((n) => {
      const midis = 'midis' in n ? n.midis : [n.midi];
      return midis.every(
        (m) => m >= ELECTRIC_GUITAR_LOW_MIDI && m <= ELECTRIC_GUITAR_HIGH_MIDI,
      );
    });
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

function clipMidis(midis: readonly number[]): readonly number[] {
  const ok = midis.filter(
    (m) => m >= ELECTRIC_GUITAR_LOW_MIDI && m <= ELECTRIC_GUITAR_HIGH_MIDI,
  );
  if (ok.length !== midis.length) return [];
  return ok;
}

function normalizeToEvents(sequence: GuitarPhraseSequence): LilyRhythmEvent[] {
  if (typeof sequence === 'string') {
    return parseLilyPondishFragment(sequence);
  }
  return sequence.map((n) => {
    const raw = 'midis' in n ? n.midis : [n.midi];
    return { beats: n.beats, midis: clipMidis(raw) };
  });
}

/**
 * Schedule notes in order: each entry uses `beats` as length in quarter-note units
 * at `bpm`. Empty `midis` advances time only (rest or fully out-of-range).
 * Chord tones share the same start time.
 */
export function playGuitarPhrase(options: PlayGuitarPhraseOptions): void {
  unlockAudioContextSync();
  if (!isElectricGuitarReady()) return;
  const { bpm, sequence, startTime, gapBeats = 0.08 } = options;
  const events = normalizeToEvents(sequence);
  const secPerQuarter = 60 / bpm;
  const gapSec = gapBeats * secPerQuarter;
  let t = startTime ?? now();

  for (const ev of events) {
    const durSec = ev.beats * secPerQuarter;
    if (ev.midis.length > 0) {
      for (const m of ev.midis) {
        playMidiNote(m, durSec, t);
      }
      t += durSec + gapSec;
    } else {
      t += durSec + gapSec;
    }
  }
}
