import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
} from '../audio/electricGuitar';
import { DEGREE_SEMITONES } from './musicDegrees';

export function parseTwoStringPatternCell(cell: string | undefined): {
  degree: string;
  isContext: boolean;
} | null {
  if (cell == null || cell === '.' || cell === '') return null;
  const isContext = cell.startsWith('[') && cell.endsWith(']');
  const degree = isContext ? cell.slice(1, -1) : cell;
  return { degree, isContext };
}

function midiForStringAndFret(
  openLowMidi: number,
  stringInterval: number,
  stringIdx: 0 | 1,
  absFret: number,
): number {
  return stringIdx === 1
    ? openLowMidi + absFret
    : openLowMidi + stringInterval + absFret;
}

function patternHasOpenLow(
  strings: readonly [readonly string[], readonly string[]],
  patternByFret: Record<number, number>,
  visRange: readonly number[],
  stringInterval: number,
  tonicPitchClass: number,
  openLowMidi: number,
): boolean {
  for (const fret of visRange) {
    const fi = patternByFret[fret];
    for (const si of [0, 1] as const) {
      const row = strings[si]!;
      const cell = fi !== undefined ? (row[fi] ?? '.') : '.';
      const p = parseTwoStringPatternCell(cell);
      if (!p || p.isContext) continue;
      const st = DEGREE_SEMITONES[p.degree];
      if (st === undefined) return false;
      const needPc = (tonicPitchClass + st + 120) % 12;
      const m = midiForStringAndFret(openLowMidi, stringInterval, si, fret);
      if (((m % 12) + 12) % 12 !== needPc) return false;
    }
  }
  return true;
}

/** Every solid (non-context, non-`.`) cell sounds within the sampled guitar range. */
function patternAllSoundedNotesInGuitarRange(
  strings: readonly [readonly string[], readonly string[]],
  stringInterval: number,
  patternByFret: Record<number, number>,
  visRange: readonly number[],
  openLowMidi: number,
): boolean {
  for (const fret of visRange) {
    const fi = patternByFret[fret];
    for (const si of [0, 1] as const) {
      const row = strings[si]!;
      const cell = fi !== undefined ? (row[fi] ?? '.') : '.';
      const p = parseTwoStringPatternCell(cell);
      if (!p || p.isContext) continue;
      const st = DEGREE_SEMITONES[p.degree];
      if (st === undefined) return false;
      const m = midiForStringAndFret(openLowMidi, stringInterval, si, fret);
      if (m < ELECTRIC_GUITAR_LOW_MIDI || m > ELECTRIC_GUITAR_HIGH_MIDI) return false;
    }
  }
  return true;
}

/**
 * MIDI values for a two-string diagram: columns left → right; within each column,
 * lower string (strings[1]) then higher (strings[0]). Omits `.` and context `[…]`.
 * Returns null if no consistent open-low tuning fits the pattern + tonic.
 */
export function midisTwoStringPatternArpeggioLowStringFirst(
  strings: readonly [readonly string[], readonly string[]],
  stringInterval: number,
  tonicPitchClass: number,
  patMinFret: number | null,
  patMaxFret: number | null,
): number[] | null {
  const row0 = strings[0];
  const row1 = strings[1];
  if (!row0?.length || !row1?.length) return null;

  const zeroIndex = row0.findIndex((_, i) =>
    [0, 1].some((si) => {
      const c = strings[si]?.[i];
      return c && c !== '.';
    }) &&
    [0, 1].every((si) => {
      const c = strings[si]?.[i];
      return !(c?.startsWith('[') && c?.endsWith(']'));
    }),
  );
  if (zeroIndex < 0) return null;

  const patternByFret: Record<number, number> = {};
  row0.forEach((_: string, fi: number) => {
    patternByFret[fi - zeroIndex] = fi;
  });

  const patternMin = -zeroIndex;
  const patternMax = row0.length - 1 - zeroIndex;
  const visMin = patMinFret !== null ? patMinFret : patternMin;
  const visMax = patMaxFret !== null ? patMaxFret : patternMax;
  const visRange = Array.from({ length: visMax - visMin + 1 }, (_, i) => visMin + i);

  let openLowMidi: number | null = null;
  outer: for (const fret of visRange) {
    const fi = patternByFret[fret];
    if (fi === undefined) continue;
    const p = parseTwoStringPatternCell(row1[fi]);
    if (!p || p.isContext) continue;
    const st = DEGREE_SEMITONES[p.degree];
    if (st === undefined) continue;
    const needPc = (tonicPitchClass + st + 120) % 12;
    for (let q = -6; q <= 7; q++) {
      const candidate = needPc + 12 * q - fret;
      if (candidate < ELECTRIC_GUITAR_LOW_MIDI - 24) continue;
      if (candidate > ELECTRIC_GUITAR_HIGH_MIDI + 24) continue;
      if (
        patternHasOpenLow(strings, patternByFret, visRange, stringInterval, tonicPitchClass, candidate) &&
        patternAllSoundedNotesInGuitarRange(
          strings,
          stringInterval,
          patternByFret,
          visRange,
          candidate,
        )
      ) {
        openLowMidi = candidate;
        break outer;
      }
    }
  }

  if (openLowMidi == null) return null;

  const midis: number[] = [];
  for (const fret of visRange) {
    const fi = patternByFret[fret];
    for (const si of [1, 0] as const) {
      const row = strings[si]!;
      const cell = fi !== undefined ? (row[fi] ?? '.') : '.';
      const p = parseTwoStringPatternCell(cell);
      if (!p || p.isContext) continue;
      const st = DEGREE_SEMITONES[p.degree];
      if (st === undefined) continue;
      const m = midiForStringAndFret(openLowMidi, stringInterval, si, fret);
      if (m >= ELECTRIC_GUITAR_LOW_MIDI && m <= ELECTRIC_GUITAR_HIGH_MIDI) {
        midis.push(m);
      }
    }
  }

  if (midis.length === 0) return null;
  return midis;
}
