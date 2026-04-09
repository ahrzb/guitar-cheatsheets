/**
 * Minimal LilyPond-inspired note grammar for sequencing guitar playback.
 *
 * - Tokens are mostly whitespace-separated; **chords** are one bracketed group: `<…>duration`.
 * - Pitch: lowercase a–g, optional accidental (`is` / `es` like LilyPond, or `#` / `b`),
 *   optional octave marks: `'` up, `,` down. Middle C is written `c'` (MIDI 60).
 * - **Chord:** `<` then one or more pitch-only tokens (spaces optional), then `>`, then duration like a single note. Example: `<c' e' g'>4` (C major on quarter notes).
 * - Duration: optional digits after pitch (`4` = quarter = 1 beat, `8` = eighth, `2` = half …)
 *   and optional dot (`4.` = dotted quarter). Omitted duration repeats the previous one (default 4).
 * - Rest: `r` with the same duration rules, e.g. `r8` or `r` after a `4` was set.
 *
 * Examples: `c'4 d'4 e'4 f'4` · `a'8 g'8 fis'4` · `bes'2 r4` · `<g' b' d''>2`
 */

import { ELECTRIC_GUITAR_HIGH_MIDI, ELECTRIC_GUITAR_LOW_MIDI } from './electricGuitar';

/**
 * One rhythmic step. `midis` empty = rest (time advances). One MIDI = single note.
 * Several = chord (simultaneous).
 */
export type LilyRhythmEvent = {
  beats: number;
  midis: readonly number[];
};

const NOTE_PC: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};

function durationToBeats(denominator: number, dotted: boolean): number {
  if (denominator <= 0) return 1;
  let q = 4 / denominator;
  if (dotted) q *= 1.5;
  return q;
}

/**
 * Parse octave: LilyPond-style `'` / `,` relative to middle `c'` (MIDI 60).
 * `steps = apostrophes - commas`; MIDI = 60 + pitchClass + 12 * (steps - 1).
 */
function midiForLetterPc(pc: number, apostrophes: number, commas: number): number {
  const steps = apostrophes - commas;
  return 60 + pc + 12 * (steps - 1);
}

/**
 * Pull `'` and `,` runs from the front of `s`; returns counts and remainder.
 */
function consumeOctaveMarks(s: string): { apos: number; commas: number; rest: string } {
  let i = 0;
  let apos = 0;
  let commas = 0;
  while (i < s.length) {
    if (s[i] === "'") {
      apos++;
      i++;
    } else if (s[i] === ',') {
      commas++;
      i++;
    } else break;
  }
  return { apos, commas, rest: s.slice(i) };
}

/**
 * Parse accidental + following octave marks from letter name already consumed.
 * Handles: `is`, `es`, `#`, `b` (flat), then `'` / `,`.
 */
function parseAccidentalAndOctave(afterLetter: string): {
  pcDelta: number;
  apostrophes: number;
  commas: number;
  rest: string;
} {
  let rest = afterLetter;
  let pcDelta = 0;

  if (rest.startsWith('is')) {
    pcDelta = 1;
    rest = rest.slice(2);
  } else if (rest.startsWith('es')) {
    pcDelta = -1;
    rest = rest.slice(2);
  } else if (rest.startsWith('s')) {
    /* LilyPond-style vowel note + `s` (e.g. `as` = A♭); not `is` which is handled above. */
    pcDelta = -1;
    rest = rest.slice(1);
  } else if (rest.startsWith('#')) {
    pcDelta = 1;
    rest = rest.slice(1);
  } else if (rest.startsWith('b')) {
    pcDelta = -1;
    rest = rest.slice(1);
  }

  const { apos, commas, rest: r2 } = consumeOctaveMarks(rest);
  return { pcDelta, apostrophes: apos, commas, rest: r2 };
}

function parseDurationSuffix(s: string, lastDen: number): {
  denominator: number;
  dotted: boolean;
  rest: string;
  consumedLen: number;
} {
  const m = s.match(/^(\d+)(\.)?/);
  if (!m) {
    return { denominator: lastDen, dotted: false, rest: s, consumedLen: 0 };
  }
  const len = m[0]!.length;
  return {
    denominator: parseInt(m[1]!, 10),
    dotted: !!m[2],
    rest: s.slice(len),
    consumedLen: len,
  };
}

/** Pitch only (letter + accidental + octave marks). No duration digits. */
function parsePitchOnlyToMidi(raw: string): number {
  const token = raw.trim().toLowerCase();
  if (!token.length) {
    throw new Error('LilyPondish: empty pitch inside chord');
  }
  const letter = token[0];
  if (letter == null || !/^[a-g]$/.test(letter)) {
    throw new Error(`LilyPondish: expected pitch inside chord, got "${raw}"`);
  }
  const { pcDelta, apostrophes, commas, rest: afterAcc } = parseAccidentalAndOctave(token.slice(1));
  if (afterAcc.length > 0) {
    throw new Error(`LilyPondish: duration not allowed inside chord bracket: "${raw}"`);
  }
  const basePc = NOTE_PC[letter];
  if (basePc === undefined) throw new Error(`LilyPondish: bad letter in "${raw}"`);
  const pc = (((basePc + pcDelta) % 12) + 12) % 12;
  return midiForLetterPc(pc, apostrophes, commas);
}

function clipMidisToGuitarRange(midis: readonly number[]): readonly number[] {
  const ok = midis.filter(
    (m) => m >= ELECTRIC_GUITAR_LOW_MIDI && m <= ELECTRIC_GUITAR_HIGH_MIDI,
  );
  if (ok.length !== midis.length) {
    return [];
  }
  return ok;
}

/**
 * Parse a fragment into events (literal MIDI per step). Rests use `midis: []`.
 * Chords use several midis at once. Does not clip to the guitar range.
 */
export function parseLilyPondishFragmentAsWritten(fragment: string): LilyRhythmEvent[] {
  const s = fragment.trim();
  const out: LilyRhythmEvent[] = [];
  let lastDen = 4;
  let i = 0;

  const skipWs = (): void => {
    while (i < s.length && /\s/.test(s[i]!)) i++;
  };

  while (true) {
    skipWs();
    if (i >= s.length) break;

    if (s[i] === '<') {
      const end = s.indexOf('>', i);
      if (end < 0) {
        throw new Error('LilyPondish: unclosed chord `<`');
      }
      const inner = s.slice(i + 1, end);
      const parts = inner
        .split(/\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length === 0) {
        throw new Error('LilyPondish: empty chord');
      }
      const midis = parts.map((p) => parsePitchOnlyToMidi(p.toLowerCase()));
      i = end + 1;
      skipWs();
      const { denominator, dotted, consumedLen } = parseDurationSuffix(s.slice(i), lastDen);
      i += consumedLen;
      lastDen = denominator;
      out.push({ beats: durationToBeats(denominator, dotted), midis });
      continue;
    }

    let j = i;
    while (j < s.length && !/\s/.test(s[j]!)) j++;
    const raw = s.slice(i, j);
    i = j;
    const token = raw.toLowerCase();

    if (token.startsWith('r')) {
      const after = token.slice(1);
      const { denominator, dotted, rest } = parseDurationSuffix(after, lastDen);
      if (rest.length > 0) {
        throw new Error(`LilyPondish: junk after rest token "${raw}": "${rest}"`);
      }
      lastDen = denominator;
      out.push({ beats: durationToBeats(denominator, dotted), midis: [] });
      continue;
    }

    const letter = token[0];
    if (letter == null || !/^[a-g]$/.test(letter)) {
      throw new Error(`LilyPondish: expected note, rest, or chord, got "${raw}"`);
    }

    const { pcDelta, apostrophes, commas, rest: afterAcc } = parseAccidentalAndOctave(token.slice(1));
    const basePc = NOTE_PC[letter];
    if (basePc === undefined) throw new Error(`LilyPondish: bad letter in "${raw}"`);
    const pc = (((basePc + pcDelta) % 12) + 12) % 12;

    const { denominator, dotted, rest } = parseDurationSuffix(afterAcc, lastDen);
    if (rest.length > 0) {
      throw new Error(`LilyPondish: junk after note "${raw}": "${rest}"`);
    }
    lastDen = denominator;

    const midi = midiForLetterPc(pc, apostrophes, commas);
    out.push({ beats: durationToBeats(denominator, dotted), midis: [midi] });
  }

  return out;
}

/**
 * Parse into rhythmic events (quarter-note beat units).
 * Any MIDI outside the guitar window makes that whole step silent (empty `midis`), same as playback.
 */
export function parseLilyPondishFragment(fragment: string): LilyRhythmEvent[] {
  return parseLilyPondishFragmentAsWritten(fragment).map((e) => ({
    beats: e.beats,
    midis: clipMidisToGuitarRange(e.midis),
  }));
}
