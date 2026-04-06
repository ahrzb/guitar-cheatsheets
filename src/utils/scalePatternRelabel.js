/**
 * Relabel two-string patterns when switching pentatonic / diatonic mode (Scales page boxes).
 * Base patterns use scale degrees relative to one parent layout (minor pent · aeolian).
 */

import { stepsMatchSet } from '../data/scaleHierarchy';

// Semitones from parent scale root for each degree symbol used in base patterns
const MINOR_PENT_ST = {
  '1': 0,
  b3: 3,
  '4': 5,
  '5': 7,
  b7: 10,
  b5: 6,
};

const AEOLIAN_ST = {
  '1': 0,
  '2': 2,
  b3: 3,
  '4': 5,
  '5': 7,
  b6: 8,
  b7: 10,
};

/** Parent minor-pent root PCs; rotation root = which of these is the new mode’s 1. */
export const PENTATONIC_MODES = [
  { label: 'Minor pentatonic (1 · ♭3 · 4 · 5 · ♭7)', modeRootSt: 0 },
  { label: 'Major pentatonic (1 · 2 · 3 · 5 · 6)', modeRootSt: 3 },
  { label: 'Suspended pent (1 · 2 · 4 · 5 · ♭7)', modeRootSt: 5 },
  { label: 'Blues / Phrygian pent (1 · ♭3 · 4 · ♭6 · ♭7)', modeRootSt: 7 },
  {
    label:
      'Ritusen / yo — root on ♭7 (1 · 2 · 4 · 5 · 6)',
    modeRootSt: 10,
  },
];

const PENT_REL_TO_NAME = [
  {
    0: '1',
    3: 'b3',
    5: '4',
    7: '5',
    10: 'b7',
  },
  { 0: '1', 2: '2', 4: '3', 7: '5', 9: '6' },
  { 0: '1', 2: '2', 5: '4', 7: '5', 10: 'b7' },
  { 0: '1', 3: 'b3', 5: '4', 8: 'b6', 10: 'b7' },
  /** Root = old ♭7: PCs map to 0, 2, 5, 7, 9 — not 1 · 2 · ♭3 · 4 · 5 (that set isn’t this rotation). */
  { 0: '1', 2: '2', 5: '4', 7: '5', 9: '6' },
];

function buildPentRelToName(modeIndex) {
  return PENT_REL_TO_NAME[modeIndex] ?? PENT_REL_TO_NAME[0];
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

function buildIntervalToDegree(modeDef) {
  const m = {};
  modeDef.intervals.forEach((iv, i) => {
    m[iv] = modeDef.degrees[i];
  });
  return m;
}

function parseCell(cell) {
  if (cell == null || cell === '.') return { raw: null, context: false };
  const context = typeof cell === 'string' && cell.startsWith('[') && cell.endsWith(']');
  const raw = context ? cell.slice(1, -1) : cell;
  return { raw, context };
}

function relabelOneCell(cell, sourceStMap, modeRootSt, relToName) {
  const { raw } = parseCell(cell);
  if (raw == null) return cell;
  const st = sourceStMap[raw];
  if (st === undefined) return cell;
  const rel = (st - modeRootSt + 12) % 12;
  const name = relToName[rel];
  if (!name) {
    return `[${raw}]`;
  }
  // Parent may mark chromatic/context in the base layout; in this mode it may be in-scale — show as a pattern tone.
  return name;
}

function relabelPatternList(patterns, sourceStMap, modeRootSt, relToName) {
  return patterns.map((p) => ({
    ...p,
    strings: p.strings.map((row) =>
      row.map((cell) => relabelOneCell(cell, sourceStMap, modeRootSt, relToName)),
    ),
  }));
}

/** @param {{ name: string, strings: string[][] }[]} patterns */
export function relabelPentatonicPatterns(patterns, modeIndex) {
  const meta = PENTATONIC_MODES[modeIndex] ?? PENTATONIC_MODES[0];
  const relToName = buildPentRelToName(modeIndex);
  return relabelPatternList(patterns, MINOR_PENT_ST, meta.modeRootSt, relToName);
}

/** @param {{ name: string, strings: string[][] }[]} patterns */
export function relabelDiatonicPatterns(patterns, modeIndex) {
  const meta = DIATONIC_MODES[modeIndex] ?? DIATONIC_MODES[0];
  const relToName = buildIntervalToDegree(meta);
  return relabelPatternList(patterns, AEOLIAN_ST, meta.modeRootSt, relToName);
}

/** Intervals & degree labels for the current pentatonic mode (tonic = degree 1). */
export function getPentatonicScaleOverview(modeIndex) {
  const map = buildPentRelToName(modeIndex);
  const intervals = Object.keys(map)
    .map(Number)
    .sort((a, b) => a - b);
  return { intervals, intervalToDegree: { ...map } };
}

/** Intervals & degree labels for the current diatonic mode (tonic = degree 1). */
export function getDiatonicScaleOverview(modeIndex) {
  const meta = DIATONIC_MODES[modeIndex] ?? DIATONIC_MODES[0];
  return {
    intervals: [...meta.intervals],
    intervalToDegree: buildIntervalToDegree(meta),
  };
}

/** Aeolian-based boxes; use with {@link relabelDiatonicPatterns}. */
export const DIATONIC_TWO_STRING_BASE_PATTERNS = [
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

/** Minor-pent–parent boxes; use with {@link relabelPentatonicPatterns}. */
export const PENTATONIC_TWO_STRING_BASE_PATTERNS = [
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

/** @returns {number | null} DIATONIC_MODES index if `activeSet` matches that mode. */
export function matchDiatonicModeIndex(activeSet) {
  for (let i = 0; i < DIATONIC_MODES.length; i++) {
    if (stepsMatchSet(DIATONIC_MODES[i].intervals, activeSet)) return i;
  }
  return null;
}

/** @returns {number | null} PENTATONIC_MODES index if `activeSet` matches that pentatonic mode. */
export function matchPentatonicModeIndex(activeSet) {
  for (let i = 0; i < PENTATONIC_MODES.length; i++) {
    const { intervals } = getPentatonicScaleOverview(i);
    if (stepsMatchSet(intervals, activeSet)) return i;
  }
  return null;
}
