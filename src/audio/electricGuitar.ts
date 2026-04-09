import { Frequency, getContext, now, Sampler, start } from 'tone';

/**
 * iOS Safari only treats AudioContext.resume() as user-gestured if it runs
 * synchronously in the tap handler — not after an `await`. Call this at the
 * very start of click/touch handlers and at the beginning of playback.
 */
export function unlockAudioContextSync(): void {
  try {
    const raw = getContext().rawContext as AudioContext;
    if (raw.state === 'suspended') void raw.resume();
  } catch {
    /* no context yet or non-browser */
  }
}

/** Typical guitar range; widen by changing these constants. */
export const ELECTRIC_GUITAR_LOW_MIDI = 40; // E2
export const ELECTRIC_GUITAR_HIGH_MIDI = 76; // E5

const GLEITZ_PC_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export type ElectricGuitarPreset = 'clean' | 'jazz';

const BASE_CLEAN =
  'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM/electric_guitar_clean-mp3/';
const BASE_JAZZ =
  'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM/electric_guitar_jazz-mp3/';

function baseUrlForPreset(preset: ElectricGuitarPreset): string {
  return preset === 'clean' ? BASE_CLEAN : BASE_JAZZ;
}

/** File basename only, e.g. `Ab3.mp3` — matches gleitz FluidR3_MP3 naming. */
export function gleitzFileForMidi(m: number): string {
  const pc = ((m % 12) + 12) % 12;
  const octave = Math.floor(m / 12) - 1;
  const name = GLEITZ_PC_NAMES[pc];
  if (name === undefined) throw new Error(`Invalid MIDI: ${m}`);
  return `${name}${octave}.mp3`;
}

export function buildSamplerUrls(lowMidi: number, highMidi: number): Record<number, string> {
  const urls: Record<number, string> = {};
  for (let m = lowMidi; m <= highMidi; m++) {
    urls[m] = gleitzFileForMidi(m);
  }
  return urls;
}

let activeSampler: Sampler | null = null;
let audioContextStarted = false;

export function isElectricGuitarReady(): boolean {
  return activeSampler !== null && activeSampler.loaded;
}

export async function ensureAudioStarted(): Promise<void> {
  unlockAudioContextSync();
  if (!audioContextStarted) {
    await start();
    audioContextStarted = true;
  }
}

/**
 * Load (or reload) samples from CDN. Call after `ensureAudioStarted()` from a user gesture.
 * Disposes any previous sampler.
 */
export function loadElectricGuitarPreset(
  preset: ElectricGuitarPreset,
  lowMidi: number = ELECTRIC_GUITAR_LOW_MIDI,
  highMidi: number = ELECTRIC_GUITAR_HIGH_MIDI,
): Promise<void> {
  activeSampler?.dispose();
  activeSampler = null;

  const urls = buildSamplerUrls(Math.min(lowMidi, highMidi), Math.max(lowMidi, highMidi));
  const baseUrl = baseUrlForPreset(preset);

  return new Promise((resolve, reject) => {
    const sampler = new Sampler({
      urls,
      baseUrl,
      release: 0.5,
      onload: () => {
        activeSampler = sampler;
        resolve();
      },
      onerror: (err) => {
        sampler.dispose();
        reject(err);
      },
    }).toDestination();
  });
}

/** Play one note; no-op if sampler not loaded or MIDI outside loaded range. */
export function playMidiNote(midi: number, durationSec: number, when?: number): void {
  unlockAudioContextSync();
  if (!activeSampler?.loaded) return;
  if (
    midi < ELECTRIC_GUITAR_LOW_MIDI ||
    midi > ELECTRIC_GUITAR_HIGH_MIDI
  ) {
    return;
  }
  const note = Frequency(midi, 'midi').toNote();
  const time = when ?? now();
  activeSampler.triggerAttackRelease(note, durationSec, time);
}

export function disposeElectricGuitar(): void {
  activeSampler?.dispose();
  activeSampler = null;
}
