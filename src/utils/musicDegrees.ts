/** Canonical degree symbol for semitone steps 0…11 (matches Scales chromatic strip / fretboard). */
export const SEMITONE_TO_DEGREE_LABEL: Record<number, string> = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: 'b5',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7',
};

/** Semitone offset from local scale degree 1 for validation & pitch naming. */
export const DEGREE_SEMITONES: Record<string, number> = {
  '1': 0,
  b2: 1,
  '#1': 1,
  '2': 2,
  b3: 3,
  '#2': 3,
  '3': 4,
  '4': 5,
  b5: 6,
  '#4': 6,
  '5': 7,
  b6: 8,
  '#5': 8,
  '6': 9,
  b7: 10,
  '#6': 10,
  '7': 11,
};

/** Tailwind-aligned circle backgrounds (TwoStringFretboard). */
export const DEGREE_COLORS: Record<string, string> = {
  '1': 'bg-amber-500 text-white',
  b2: 'bg-pink-500 text-white',
  '#1': 'bg-pink-500 text-white',
  '2': 'bg-teal-500 text-white',
  b3: 'bg-green-600 text-white',
  '#2': 'bg-green-600 text-white',
  '3': 'bg-emerald-400 text-white',
  '4': 'bg-orange-500 text-white',
  b5: 'bg-red-500 text-white',
  '#4': 'bg-red-500 text-white',
  '5': 'bg-blue-500 text-white',
  b6: 'bg-indigo-400 text-white',
  '#5': 'bg-indigo-400 text-white',
  '6': 'bg-cyan-500 text-white',
  b7: 'bg-purple-500 text-white',
  '#6': 'bg-purple-500 text-white',
  '7': 'bg-rose-600 text-white',
};

/**
 * Letter note names on chord diagram RHS (e.g. A minor spelling). Merged with degree symbols in
 * `CHORD_DIAGRAM_LABEL_COLORS` for ChordDiagram / ShapeFilterFretboard.
 */
export const NOTE_NAME_LABEL_COLORS: Record<string, string> = {
  A: 'bg-amber-500 text-white',
  B: 'bg-teal-500 text-white',
  C: 'bg-green-600 text-white',
  D: 'bg-orange-500 text-white',
  E: 'bg-blue-500 text-white',
  F: 'bg-indigo-400 text-white',
  G: 'bg-purple-500 text-white',
};

export const CHORD_DIAGRAM_LABEL_COLORS: Record<string, string> = {
  ...DEGREE_COLORS,
  ...NOTE_NAME_LABEL_COLORS,
};

/** Solid fills for SVG (matches DEGREE_COLORS). */
export const DEGREE_HEX: Record<string, string> = {
  '1': '#f59e0b',
  b2: '#ec4899',
  '#1': '#ec4899',
  '2': '#14b8a6',
  b3: '#16a34a',
  '#2': '#16a34a',
  '3': '#34d399',
  '4': '#f97316',
  b5: '#ef4444',
  '#4': '#ef4444',
  '5': '#3b82f6',
  b6: '#818cf8',
  '#5': '#818cf8',
  '6': '#06b6d4',
  b7: '#a855f7',
  '#6': '#a855f7',
  '7': '#e11d48',
};
