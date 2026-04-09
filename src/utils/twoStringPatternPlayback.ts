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

/** MIDI at a cell: string 1 = lower row, string 0 = higher; `absFret` is diagram offset. */
export function midiAtTwoStringCell(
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
      const m = midiAtTwoStringCell(openLowMidi, stringInterval, si, fret);
      if (((m % 12) + 12) % 12 !== needPc) return false;
    }
  }
  return true;
}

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
      const m = midiAtTwoStringCell(openLowMidi, stringInterval, si, fret);
      if (m < ELECTRIC_GUITAR_LOW_MIDI || m > ELECTRIC_GUITAR_HIGH_MIDI) return false;
    }
  }
  return true;
}

export type TwoStringArpeggioStep = {
  midi: number;
  /** Diagram fret offset (same as column labels). */
  fret: number;
  /** 0 = top row (higher string), 1 = bottom row — play bottom row left→right, then top row left→right. */
  stringIdx: 0 | 1;
};

function collectArpeggioSteps(
  strings: readonly [readonly string[], readonly string[]],
  stringInterval: number,
  patternByFret: Record<number, number>,
  visRange: readonly number[],
  openLowMidi: number,
): TwoStringArpeggioStep[] {
  const steps: TwoStringArpeggioStep[] = [];
  for (const si of [1, 0] as const) {
    for (const fret of visRange) {
      const fi = patternByFret[fret];
      const row = strings[si]!;
      const cell = fi !== undefined ? (row[fi] ?? '.') : '.';
      const p = parseTwoStringPatternCell(cell);
      if (!p || p.isContext) continue;
      const st = DEGREE_SEMITONES[p.degree];
      if (st === undefined) continue;
      const m = midiAtTwoStringCell(openLowMidi, stringInterval, si, fret);
      if (m >= ELECTRIC_GUITAR_LOW_MIDI && m <= ELECTRIC_GUITAR_HIGH_MIDI) {
        steps.push({ midi: m, fret, stringIdx: si });
      }
    }
  }
  return steps;
}

export type TwoStringPatternPlaybackResolved = {
  midis: number[];
  /** Parallel to `midis`: exact diagram cell for each sounded step. */
  steps: TwoStringArpeggioStep[];
  openLowMidi: number;
};

/**
 * Consistent open-string tuning + arpeggio midis. When several octave shifts work,
 * prefers the one whose mean pitch sits nearest the middle of the sampled guitar range
 * (similar spirit to the scale-page 4th-register arpeggio).
 */
export function resolveTwoStringPatternPlayback(
  strings: readonly [readonly string[], readonly string[]],
  stringInterval: number,
  tonicPitchClass: number,
  patMinFret: number | null,
  patMaxFret: number | null,
): TwoStringPatternPlaybackResolved | null {
  const row0 = strings[0];
  const row1 = strings[1];
  if (!row0?.length || !row1?.length) return null;

  const zeroIndex = row0.findIndex(
    (_, i) =>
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

  const candidates: number[] = [];
  const seen = new Set<number>();

  for (const fret of visRange) {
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
        if (!seen.has(candidate)) {
          seen.add(candidate);
          candidates.push(candidate);
        }
      }
    }
  }

  if (candidates.length === 0) return null;

  const targetMid =
    (ELECTRIC_GUITAR_LOW_MIDI + ELECTRIC_GUITAR_HIGH_MIDI) / 2;

  let bestOpen = candidates[0]!;
  let bestScore = Infinity;
  for (const open of candidates) {
    const steps = collectArpeggioSteps(
      strings,
      stringInterval,
      patternByFret,
      visRange,
      open,
    );
    if (steps.length === 0) continue;
    const mean = steps.reduce((a, st) => a + st.midi, 0) / steps.length;
    const score = Math.abs(mean - targetMid);
    if (score < bestScore) {
      bestScore = score;
      bestOpen = open;
    }
  }

  const steps = collectArpeggioSteps(
    strings,
    stringInterval,
    patternByFret,
    visRange,
    bestOpen,
  );
  if (steps.length === 0) return null;

  const midis = steps.map((s) => s.midi);
  return { midis, steps, openLowMidi: bestOpen };
}

/**
 * Bottom string row left→right, then top string row left→right (diagram order).
 * @deprecated Use {@link resolveTwoStringPatternPlayback} when you need `openLowMidi` for UI.
 */
export function midisTwoStringPatternArpeggioRowWise(
  strings: readonly [readonly string[], readonly string[]],
  stringInterval: number,
  tonicPitchClass: number,
  patMinFret: number | null,
  patMaxFret: number | null,
): number[] | null {
  return resolveTwoStringPatternPlayback(
    strings,
    stringInterval,
    tonicPitchClass,
    patMinFret,
    patMaxFret,
  )?.midis ?? null;
}
