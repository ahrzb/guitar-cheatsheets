/**
 * Minimal LilyPond-inspired note grammar for sequencing guitar playback.
 *
 * - Tokens are whitespace-separated.
 * - Pitch: lowercase a–g, optional accidental (`is` / `es` like LilyPond, or `#` / `b`),
 *   optional octave marks: `'` up, `,` down. Middle C is written `c'` (MIDI 60).
 * - Duration: optional digits after pitch (`4` = quarter = 1 beat, `8` = eighth, `2` = half …)
 *   and optional dot (`4.` = dotted quarter). Omitted duration repeats the previous one (default 4).
 * - Rest: `r` with the same duration rules, e.g. `r8` or `r` after a `4` was set.
 *
 * Examples: `c'4 d'4 e'4 f'4` · `a'8 g'8 fis'4` · `bes'2 r4`
 */

import { ELECTRIC_GUITAR_HIGH_MIDI, ELECTRIC_GUITAR_LOW_MIDI } from './electricGuitar';

/** One sounded or silent timestep. `midi: null` is a rest (time advances, no note). */
export type LilyRhythmEvent = {
  beats: number;
  midi: number | null;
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
} {
  const m = s.match(/^(\d+)(\.)?/);
  if (!m) {
    return { denominator: lastDen, dotted: false, rest: s };
  }
  return {
    denominator: parseInt(m[1]!, 10),
    dotted: !!m[2],
    rest: s.slice(m[0]!.length),
  };
}

/**
 * Parse a fragment into events with literal MIDI for each note (only rests use `midi: null`).
 * Does not clip to the guitar range — use for validation / “can this be played as written?”.
 */
export function parseLilyPondishFragmentAsWritten(fragment: string): LilyRhythmEvent[] {
  const tokens = fragment
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const out: LilyRhythmEvent[] = [];
  let lastDen = 4;

  for (const raw of tokens) {
    const token = raw.toLowerCase();
    if (token.startsWith('r')) {
      const after = token.slice(1);
      const { denominator, dotted, rest } = parseDurationSuffix(after, lastDen);
      if (rest.length > 0) {
        throw new Error(`LilyPondish: junk after rest token "${raw}": "${rest}"`);
      }
      lastDen = denominator;
      out.push({ beats: durationToBeats(denominator, dotted), midi: null });
      continue;
    }

    const letter = token[0];
    if (letter == null || !/^[a-g]$/.test(letter)) {
      throw new Error(`LilyPondish: expected note or rest, got "${raw}"`);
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
    out.push({ beats: durationToBeats(denominator, dotted), midi });
  }

  return out;
}

/**
 * Parse a whitespace-separated fragment into rhythmic events (quarter-note beat units).
 * Notes outside the guitar MIDI window are turned into time-only steps (`midi: null`), same as playback.
 */
export function parseLilyPondishFragment(fragment: string): LilyRhythmEvent[] {
  return parseLilyPondishFragmentAsWritten(fragment).map((e) =>
    e.midi != null && (e.midi < ELECTRIC_GUITAR_LOW_MIDI || e.midi > ELECTRIC_GUITAR_HIGH_MIDI)
      ? { beats: e.beats, midi: null }
      : e,
  );
}
