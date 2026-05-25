/**
 * Relabel two-string patterns when switching pentatonic / diatonic mode (Scales page boxes).
 * Base patterns use scale degrees relative to one parent layout (minor pent · aeolian).
 */

import { stepsMatchSet } from '../data/scaleHierarchy';
import { DEGREE_SEMITONES } from './musicDegrees';
import { midiAtTwoStringCell, resolveTwoStringPatternPlayback } from './twoStringPatternPlayback';

/** How Scales orders two-string pattern boxes in each section. */
export type TwoStringPatternSortMode = 'degree' | 'lowPitch';

const MINOR_PENT_ST: Record<string, number> = {
  '1': 0,
  b3: 3,
  '4': 5,
  '5': 7,
  b7: 10,
  b5: 6,
};

const AEOLIAN_ST: Record<string, number> = {
  '1': 0,
  '2': 2,
  b3: 3,
  '4': 5,
  '5': 7,
  b6: 8,
  b7: 10,
};

export const PENTATONIC_MODES = [
  { label: 'Minor pentatonic (1 · ♭3 · 4 · 5 · ♭7)', modeRootSt: 0 },
  { label: 'Major pentatonic (1 · 2 · 3 · 5 · 6)', modeRootSt: 3 },
  {
    label: 'Dominant pentatonic / mixolydian pent (1 · 2 · 4 · 5 · ♭7)',
    modeRootSt: 5,
  },
  { label: 'Blues / Phrygian pent (1 · ♭3 · 4 · ♭6 · ♭7)', modeRootSt: 7 },
  {
    label: 'Ritusen / yo — root on ♭7 (1 · 2 · 4 · 5 · 6)',
    modeRootSt: 10,
  },
] as const;

const PENT_REL_TO_NAME: Record<number, string>[] = [
  { 0: '1', 3: 'b3', 5: '4', 7: '5', 10: 'b7' },
  { 0: '1', 2: '2', 4: '3', 7: '5', 9: '6' },
  { 0: '1', 2: '2', 5: '4', 7: '5', 10: 'b7' },
  { 0: '1', 3: 'b3', 5: '4', 8: 'b6', 10: 'b7' },
  { 0: '1', 2: '2', 5: '4', 7: '5', 9: '6' },
];

function buildPentRelToName(modeIndex: number): Record<number, string> {
  return PENT_REL_TO_NAME[modeIndex] ?? PENT_REL_TO_NAME[0]!;
}

export const DIATONIC_MODES = [
  {
    label: 'Aeolian (natural minor)',
    modeRootSt: 0,
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  },
  {
    label: 'Ionian (major)',
    modeRootSt: 3,
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degrees: ['1', '2', '3', '4', '5', '6', '7'],
  },
  {
    label: 'Dorian',
    modeRootSt: 5,
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'],
  },
  {
    label: 'Phrygian',
    modeRootSt: 7,
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
  },
  {
    label: 'Lydian',
    modeRootSt: 8,
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degrees: ['1', '2', '3', '#4', '5', '6', '7'],
  },
  {
    label: 'Mixolydian',
    modeRootSt: 10,
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degrees: ['1', '2', '3', '4', '5', '6', 'b7'],
  },
  {
    label: 'Locrian',
    modeRootSt: 2,
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
  },
];

type DiatonicModeDef = (typeof DIATONIC_MODES)[number];

function buildIntervalToDegree(modeDef: DiatonicModeDef): Record<number, string> {
  const m: Record<number, string> = {};
  modeDef.intervals.forEach((iv, i) => {
    const sym = modeDef.degrees[i];
    if (sym !== undefined) m[iv] = sym;
  });
  return m;
}

function parseCell(cell: string | null | undefined): { raw: string | null; context: boolean } {
  if (cell == null || cell === '.') return { raw: null, context: false };
  const context = cell.startsWith('[') && cell.endsWith(']');
  const raw = context ? cell.slice(1, -1) : cell;
  return { raw, context };
}

function relabelOneCell(
  cell: string,
  sourceStMap: Record<string, number>,
  modeRootSt: number,
  relToName: Record<number, string>,
): string {
  const { raw } = parseCell(cell);
  if (raw == null) return cell;
  const st = sourceStMap[raw];
  if (st === undefined) return cell;
  const rel = (st - modeRootSt + 12) % 12;
  const name = relToName[rel];
  if (!name) {
    return `[${raw}]`;
  }
  return name;
}

export type TwoStringPattern = {
  name: string;
  strings: string[][];
};

function relabelPatternList(
  patterns: TwoStringPattern[],
  sourceStMap: Record<string, number>,
  modeRootSt: number,
  relToName: Record<number, string>,
): TwoStringPattern[] {
  return patterns.map((p) => ({
    ...p,
    strings: p.strings.map((row) =>
      row.map((cell) => relabelOneCell(cell, sourceStMap, modeRootSt, relToName)),
    ),
  }));
}

function pentatonicModeMeta(modeIndex: number): (typeof PENTATONIC_MODES)[number] {
  return PENTATONIC_MODES[modeIndex] ?? PENTATONIC_MODES[0]!;
}

function diatonicModeMeta(modeIndex: number): DiatonicModeDef {
  return DIATONIC_MODES[modeIndex] ?? DIATONIC_MODES[0]!;
}

export function relabelPentatonicPatterns(patterns: TwoStringPattern[], modeIndex: number): TwoStringPattern[] {
  const meta = pentatonicModeMeta(modeIndex);
  const relToName = buildPentRelToName(modeIndex);
  return relabelPatternList(patterns, MINOR_PENT_ST, meta.modeRootSt, relToName);
}

export function relabelDiatonicPatterns(patterns: TwoStringPattern[], modeIndex: number): TwoStringPattern[] {
  const meta = diatonicModeMeta(modeIndex);
  const relToName = buildIntervalToDegree(meta);
  return relabelPatternList(patterns, AEOLIAN_ST, meta.modeRootSt, relToName);
}

export function getPentatonicScaleOverview(modeIndex: number): {
  intervals: number[];
  intervalToDegree: Record<number, string>;
} {
  const map = buildPentRelToName(modeIndex);
  const intervals = Object.keys(map)
    .map(Number)
    .sort((a, b) => a - b);
  return { intervals, intervalToDegree: { ...map } };
}

export function getDiatonicScaleOverview(modeIndex: number): {
  intervals: number[];
  intervalToDegree: Record<number, string>;
} {
  const meta = diatonicModeMeta(modeIndex);
  return {
    intervals: [...meta.intervals],
    intervalToDegree: buildIntervalToDegree(meta),
  };
}

export const DIATONIC_TWO_STRING_BASE_PATTERNS: TwoStringPattern[] = [
  {
    name: 'Box 1',
    strings: [
      ['4', '.', '5', 'b6'],
      ['1', '.', '2', 'b3'],
    ],
  },
  {
    name: 'Box 2',
    strings: [
      ['5', 'b6', '.', 'b7'],
      ['2', 'b3', '.', '4'],
    ],
  },
  {
    name: 'Box 3',
    strings: [
      ['b6', '.', 'b7', '.', '1'],
      ['b3', '.', '4', '.', '5'],
    ],
  },
  {
    name: 'Box 4',
    strings: [
      ['b7', '.', '1', '.', '2'],
      ['4', '.', '5', 'b6', '.'],
    ],
  },
  {
    name: 'Box 5',
    strings: [
      ['1', '.', '2', 'b3'],
      ['5', 'b6', '.', 'b7'],
    ],
  },
  {
    name: 'Box 6',
    strings: [
      ['.', '2', 'b3', '.', '4'],
      ['b6', '.', 'b7', '.', '1'],
    ],
  },
  {
    name: 'Box 7',
    strings: [
      ['b3', '.', '4', '.', '5'],
      ['b7', '.', '1', '.', '2'],
    ],
  },
];

export const PENTATONIC_TWO_STRING_BASE_PATTERNS: TwoStringPattern[] = [
  {
    name: 'Box 1',
    strings: [
      ['.', '1', '.', '.', 'b3'],
      ['[b5]', '5', '.', '.', 'b7'],
    ],
  },
  {
    name: 'Box 2',
    strings: [
      ['b3', '.', '4', '[b5]'],
      ['b7', '.', '1', '.'],
    ],
  },
  {
    name: 'Box 3',
    strings: [
      ['4', '[b5]', '5', '.'],
      ['1', '.', '.', 'b3'],
    ],
  },
  {
    name: 'Box 4',
    strings: [
      ['[b5]', '5', '.', '.', 'b7'],
      ['.', '.', 'b3', '.', '4'],
    ],
  },
  {
    name: 'Box 5',
    strings: [
      ['b7', '.', '1'],
      ['4', '[b5]', '5'],
    ],
  },
];

export function matchDiatonicModeIndex(activeSet: Set<number>): number | null {
  for (let i = 0; i < DIATONIC_MODES.length; i++) {
    if (stepsMatchSet(DIATONIC_MODES[i]!.intervals, activeSet)) return i;
  }
  return null;
}

export function matchPentatonicModeIndex(activeSet: Set<number>): number | null {
  for (let i = 0; i < PENTATONIC_MODES.length; i++) {
    const { intervals } = getPentatonicScaleOverview(i);
    if (stepsMatchSet(intervals, activeSet)) return i;
  }
  return null;
}

function parsePatternCell(cell: string | undefined): { degree: string; isContext: boolean } | null {
  if (cell == null || cell === '.' || cell === '') return null;
  const isContext = cell.startsWith('[') && cell.endsWith(']');
  const degree = isContext ? cell.slice(1, -1) : cell;
  return { degree, isContext };
}

/**
 * Semitone offset of the first pattern degree on the bottom (low) string when scanning frets
 * left→right over the same visible range as `TwoStringFretboard` — i.e. the scale degree of the
 * bottom-left “anchor” note in the box (skipping empty cells and context / bracketed cells).
 */
export function twoStringPatternBottomLeftDegreeSemitone(
  pattern: Pick<TwoStringPattern, 'strings'>,
  minFret: number | null,
  maxFret: number | null,
): number {
  const strings = pattern.strings;
  const row0 = strings[0];
  const row1 = strings[1];
  if (!row0 || !row1) return 999;

  const zeroIndex = row0.findIndex(
    (_, i) =>
      [0, 1].some((si) => {
        const c = strings[si]?.[i];
        return Boolean(c && c !== '.');
      }) &&
      [0, 1].every((si) => {
        const c = strings[si]?.[i];
        return !(c?.startsWith('[') && c?.endsWith(']'));
      }),
  );
  if (zeroIndex === -1) return 999;

  const patternByFret: Record<number, number> = {};
  row0.forEach((_: string, fi: number) => {
    patternByFret[fi - zeroIndex] = fi;
  });

  const patternMin = -zeroIndex;
  const patternMax = row0.length - 1 - zeroIndex;
  const visMin = minFret != null ? minFret : patternMin;
  const visMax = maxFret != null ? maxFret : patternMax;

  for (let fret = visMin; fret <= visMax; fret++) {
    const fi = patternByFret[fret];
    if (fi === undefined) continue;
    const parsed = parsePatternCell(row1[fi]);
    if (!parsed || parsed.isContext) continue;
    const st = DEGREE_SEMITONES[parsed.degree];
    if (st === undefined) continue;
    return st;
  }

  return 999;
}

/**
 * MIDI of the first sounded note on the bottom string (left→right in the visible fret range),
 * using the same open-string resolution as playback (mid-register preference). Large sentinel if unknown.
 */
export function twoStringPatternBottomLeftMidiInView(
  pattern: Pick<TwoStringPattern, 'strings'>,
  minFret: number | null,
  maxFret: number | null,
  stringInterval: number,
  tonicPitchClass: number,
): number {
  const strings = pattern.strings as [string[], string[]];
  const resolved = resolveTwoStringPatternPlayback(
    strings,
    stringInterval,
    tonicPitchClass,
    minFret,
    maxFret,
  );
  if (resolved == null) return 999_999;

  const row0 = strings[0];
  const row1 = strings[1];
  if (!row0 || !row1) return 999_999;

  const zeroIndex = row0.findIndex(
    (_, i) =>
      [0, 1].some((si) => {
        const c = strings[si]?.[i];
        return Boolean(c && c !== '.');
      }) &&
      [0, 1].every((si) => {
        const c = strings[si]?.[i];
        return !(c?.startsWith('[') && c?.endsWith(']'));
      }),
  );
  if (zeroIndex === -1) return 999_999;

  const patternByFret: Record<number, number> = {};
  row0.forEach((_: string, fi: number) => {
    patternByFret[fi - zeroIndex] = fi;
  });

  const patternMin = -zeroIndex;
  const patternMax = row0.length - 1 - zeroIndex;
  const visMin = minFret != null ? minFret : patternMin;
  const visMax = maxFret != null ? maxFret : patternMax;

  for (let fret = visMin; fret <= visMax; fret++) {
    const fi = patternByFret[fret];
    if (fi === undefined) continue;
    const parsed = parsePatternCell(row1[fi]);
    if (!parsed || parsed.isContext) continue;
    const st = DEGREE_SEMITONES[parsed.degree];
    if (st === undefined) continue;
    return midiAtTwoStringCell(resolved.openLowMidi, stringInterval, 1, fret);
  }

  return 999_999;
}

/** Stable order for Scales two-string grid: lowest bottom-string anchor degree in the visible box first. */
export function sortTwoStringPatternsByBottomLeftInView<T extends Pick<TwoStringPattern, 'strings'>>(
  patterns: T[],
  minFret: number | null,
  maxFret: number | null,
): T[] {
  return [...patterns].sort(
    (a, b) =>
      twoStringPatternBottomLeftDegreeSemitone(a, minFret, maxFret) -
      twoStringPatternBottomLeftDegreeSemitone(b, minFret, maxFret),
  );
}

/** Same anchor cell as degree sort, but order by sounding pitch (MIDI) of that bottom-string note. */
export function sortTwoStringPatternsByBottomLeftMidiInView<T extends Pick<TwoStringPattern, 'strings'>>(
  patterns: T[],
  minFret: number | null,
  maxFret: number | null,
  stringInterval: number,
  tonicPitchClass: number,
): T[] {
  return [...patterns].sort((a, b) => {
    const ma = twoStringPatternBottomLeftMidiInView(
      a,
      minFret,
      maxFret,
      stringInterval,
      tonicPitchClass,
    );
    const mb = twoStringPatternBottomLeftMidiInView(
      b,
      minFret,
      maxFret,
      stringInterval,
      tonicPitchClass,
    );
    if (ma !== mb) return ma - mb;
    return (
      twoStringPatternBottomLeftDegreeSemitone(a, minFret, maxFret) -
      twoStringPatternBottomLeftDegreeSemitone(b, minFret, maxFret)
    );
  });
}
