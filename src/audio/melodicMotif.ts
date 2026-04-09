import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
} from './electricGuitar';

/** One note: pitch + length in quarter-note beats (1 = quarter, 2 = half, 0.5 = eighth). */
export type MotifNote = {
  midi: number;
  beats: number;
};

/** Ordered sequence for dictation / playback (MIDI-like, no absolute timestamps). */
export type MelodicMotif = {
  notes: MotifNote[];
};

export type GenerateMotifOptions = {
  /** Inclusive MIDI bounds (defaults to loaded guitar range). */
  lowMidi?: number;
  highMidi?: number;
  /** Number of quarter-note steps (default 4). */
  noteCount?: number;
  /** Max semitone jump between consecutive notes (default 7). */
  maxLeap?: number;
};

function clampMidi(m: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, m));
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

/**
 * Random walk in MIDI space with bounded leaps and rhythmic variety.
 * Pure data — use `playGuitarPhrase` from `./guitarPhrase` for playback.
 */
export function generateMelodicMotif(options: GenerateMotifOptions = {}): MelodicMotif {
  const low = options.lowMidi ?? ELECTRIC_GUITAR_LOW_MIDI;
  const high = options.highMidi ?? ELECTRIC_GUITAR_HIGH_MIDI;
  const n = Math.max(2, Math.min(12, options.noteCount ?? 4));
  const maxLeap = options.maxLeap ?? 7;

  const span = high - low;
  let midi = low + Math.floor(Math.random() * (span + 1));
  const notes: MotifNote[] = [];

  for (let i = 0; i < n; i++) {
    notes.push({
      midi,
      beats: 1,
    });
    if (i < n - 1) {
      const delta = Math.floor(Math.random() * (2 * maxLeap + 1)) - maxLeap;
      midi = clampMidi(midi + delta, low, high);
    }
  }

  return { notes };
}

/**
 * Pitch classes in a key: tonic PC plus each scale step (semitones from root).
 */
export function scalePitchClasses(rootPc: number, scaleStepsFromRoot: readonly number[]): Set<number> {
  return new Set(
    scaleStepsFromRoot.map((st) => (((rootPc + st) % 12) + 12) % 12),
  );
}

/** All MIDI notes in range whose pitch class belongs to the scale. */
export function midisForScaleOnGuitar(
  rootPc: number,
  scaleStepsFromRoot: readonly number[],
  lowMidi: number = ELECTRIC_GUITAR_LOW_MIDI,
  highMidi: number = ELECTRIC_GUITAR_HIGH_MIDI,
): number[] {
  const pcs = scalePitchClasses(rootPc, scaleStepsFromRoot);
  const out: number[] = [];
  for (let m = lowMidi; m <= highMidi; m++) {
    if (pcs.has(((m % 12) + 12) % 12)) out.push(m);
  }
  return out;
}

/** Lowest MIDI in range with this pitch class (the scale root in the crawl range). */
export function lowestMidiWithPitchClass(
  pitchClass: number,
  lowMidi: number = ELECTRIC_GUITAR_LOW_MIDI,
  highMidi: number = ELECTRIC_GUITAR_HIGH_MIDI,
): number | null {
  const pc = ((pitchClass % 12) + 12) % 12;
  for (let m = lowMidi; m <= highMidi; m++) {
    if (((m % 12) + 12) % 12 === pc) return m;
  }
  return null;
}

/** Perfect fourth above the root (scale degree 4) — octave register for arpeggios. */
export const ARPEGGIO_REGISTER_ANCHOR_SEMITONE = 5;

function midisForScaleArpeggioRootLowest(
  tonicPitchClass: number,
  intervalsSorted: readonly number[],
  lowMidi: number,
  highMidi: number,
): number[] | null {
  const root = lowestMidiWithPitchClass(tonicPitchClass, lowMidi, highMidi);
  if (root == null) return null;
  return intervalsSorted.map((st) => {
    let m = root + st;
    while (m > highMidi) m -= 12;
    while (m < lowMidi) m += 12;
    return m;
  });
}

/**
 * Prefer a “fourth-register” voicing: anchor the subdominant (perfect 4th = +5 semitones)
 * to the MIDI in range closest to the middle of the guitar, then map each interval by
 * semitone distance from that anchor so octave choice stays musically centered.
 */
function midisForScaleArpeggioFourthRegister(
  tonicPitchClass: number,
  intervalsSorted: readonly number[],
  lowMidi: number,
  highMidi: number,
): number[] | null {
  const tonicPc = ((tonicPitchClass % 12) + 12) % 12;
  const anchorPc = (tonicPc + ARPEGGIO_REGISTER_ANCHOR_SEMITONE + 12) % 12;
  const midTarget = (lowMidi + highMidi) / 2;
  let anchorMidi: number | null = null;
  let bestDist = Infinity;
  for (let m = lowMidi; m <= highMidi; m++) {
    if (((m % 12) + 12) % 12 !== anchorPc) continue;
    const d = Math.abs(m - midTarget);
    if (d < bestDist) {
      bestDist = d;
      anchorMidi = m;
    }
  }
  if (anchorMidi == null) {
    return midisForScaleArpeggioRootLowest(tonicPitchClass, intervalsSorted, lowMidi, highMidi);
  }
  return intervalsSorted.map((st) => {
    let m = anchorMidi! + (st - ARPEGGIO_REGISTER_ANCHOR_SEMITONE);
    while (m > highMidi) m -= 12;
    while (m < lowMidi) m += 12;
    return m;
  });
}

export type MidisForScaleArpeggioRegister = 'fourth' | 'rootLowest';

/**
 * One MIDI per active scale degree in ascending interval order.
 * Default **`fourth`**: octave choice centered via the 4th scale degree (subdominant) in range.
 * Use **`rootLowest`** for the legacy “lowest tonic in range” crawl.
 */
export function midisForScaleArpeggio(
  tonicPitchClass: number,
  intervalsSorted: readonly number[],
  lowMidi: number = ELECTRIC_GUITAR_LOW_MIDI,
  highMidi: number = ELECTRIC_GUITAR_HIGH_MIDI,
  register: MidisForScaleArpeggioRegister = 'fourth',
): number[] | null {
  if (register === 'rootLowest') {
    return midisForScaleArpeggioRootLowest(tonicPitchClass, intervalsSorted, lowMidi, highMidi);
  }
  return midisForScaleArpeggioFourthRegister(tonicPitchClass, intervalsSorted, lowMidi, highMidi);
}

/**
 * Highest MIDI in range with this pitch class such that `midi <= maxInclusive`
 * (e.g. highest tonic still at or below the phrase’s lowest note).
 */
export function highestMidiWithPitchClassAtOrBelow(
  pitchClass: number,
  maxInclusive: number,
  lowMidi: number = ELECTRIC_GUITAR_LOW_MIDI,
  highMidi: number = ELECTRIC_GUITAR_HIGH_MIDI,
): number | null {
  const pc = ((pitchClass % 12) + 12) % 12;
  let best: number | null = null;
  for (let m = lowMidi; m <= highMidi; m++) {
    if (((m % 12) + 12) % 12 !== pc) continue;
    if (m <= maxInclusive && (best === null || m > best)) best = m;
  }
  return best;
}

/**
 * Root reference for ear training: before a phrase, lowest tonic in range; after
 * `New phrase`, highest tonic that is still ≤ every note in the motif (or `null` if none fit).
 */
export function earTrainingReferenceMidi(
  tonicPitchClass: number,
  motif: MelodicMotif | null | undefined,
  lowMidi: number = ELECTRIC_GUITAR_LOW_MIDI,
  highMidi: number = ELECTRIC_GUITAR_HIGH_MIDI,
): number | null {
  if (!motif?.notes.length) {
    return lowestMidiWithPitchClass(tonicPitchClass, lowMidi, highMidi);
  }
  const minPhrase = Math.min(...motif.notes.map((n) => n.midi));
  return highestMidiWithPitchClassAtOrBelow(tonicPitchClass, minPhrase, lowMidi, highMidi);
}

function pickNextInScale(
  prev: number,
  allowed: readonly number[],
  maxLeap: number,
): number {
  const candidates = allowed.filter((m) => Math.abs(m - prev) <= maxLeap);
  if (candidates.length > 0) return pick(candidates);
  return pick(allowed);
}

export type GenerateScaleMotifOptions = {
  rootPc: number;
  scaleSteps: readonly number[];
  lowMidi?: number;
  highMidi?: number;
  /** Max semitone jump between consecutive notes (default 7). */
  maxLeap?: number;
};

/** Ear-training phrases are four quarter notes (one 4/4 bar). */
export const EAR_TRAINING_PHRASE_QUARTERS = 4;

/** Random walk restricted to scale tones. Always **four quarter notes** (one bar of 4/4). */
export function generateScaleMotif(options: GenerateScaleMotifOptions): MelodicMotif {
  const low = options.lowMidi ?? ELECTRIC_GUITAR_LOW_MIDI;
  const high = options.highMidi ?? ELECTRIC_GUITAR_HIGH_MIDI;
  const allowed = midisForScaleOnGuitar(options.rootPc, options.scaleSteps, low, high);
  const maxLeap = options.maxLeap ?? 7;

  if (allowed.length === 0) {
    return { notes: [] };
  }

  let midi = pick(allowed);
  const notes: MotifNote[] = [];
  for (let i = 0; i < EAR_TRAINING_PHRASE_QUARTERS; i++) {
    notes.push({ midi, beats: 1 });
    if (i < EAR_TRAINING_PHRASE_QUARTERS - 1) {
      midi = pickNextInScale(midi, allowed, maxLeap);
    }
  }
  return { notes };
}

/** Beat length of the whole motif (quarters). */
export function motifLengthInBeats(motif: MelodicMotif): number {
  return motif.notes.reduce((s, n) => s + n.beats, 0);
}

export function midiToNoteLabel(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = PITCH_CLASS_NAMES[pc];
  if (name === undefined) return '?';
  return `${name}${octave}`;
}

/** Human-readable answer line for practice UI (pitch + duration in quarters). */
export function formatMotifAnswer(motif: MelodicMotif): string {
  return motif.notes
    .map((n) => `${midiToNoteLabel(n.midi)} (${n.beats === 0.5 ? '½' : n.beats}q)`)
    .join(' → ');
}

/** Pitch-only check: same MIDI sequence (ignores rhythm). */
export function motifPitchesMatchMidis(motif: MelodicMotif, midis: readonly number[]): boolean {
  if (motif.notes.length === 0 || motif.notes.length !== midis.length) return false;
  return motif.notes.every((n, i) => n.midi === midis[i]);
}

/** Ear-training presets: steps are semitones from the tonic (same convention as scale catalog). */
export const EAR_TRAINING_SCALE_PRESETS = [
  { id: 'major', label: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] as const },
  { id: 'natural_minor', label: 'Natural minor', steps: [0, 2, 3, 5, 7, 8, 10] as const },
] as const;

export type EarTrainingScaleId = (typeof EAR_TRAINING_SCALE_PRESETS)[number]['id'];
