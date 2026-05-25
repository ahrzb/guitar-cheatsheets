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
 * Solid fills for SVG by absolute pitch class 0–11 (C…B).
 * Colors mirror DEGREE_HEX mapped to C as tonic, so pitch mode and degree mode
 * look identical for a C-rooted scale/chord.
 * Hex values match the Tailwind v4 OKLCH palette (converted to sRGB hex).
 */
export const PITCH_CLASS_HEX: Record<number, string> = {
  0:  '#fe9a00', // C   — amber-500   (≡ degree 1)
  1:  '#f6339a', // C#  — pink-500    (≡ degree b2)
  2:  '#00bba7', // D   — teal-500    (≡ degree 2)
  3:  '#00a63e', // D#  — green-600   (≡ degree b3)
  4:  '#00d492', // E   — emerald-400 (≡ degree 3)
  5:  '#ff6900', // F   — orange-500  (≡ degree 4)
  6:  '#fb2c36', // F#  — red-500     (≡ degree b5)
  7:  '#2b7fff', // G   — blue-500    (≡ degree 5)
  8:  '#7c86ff', // G#  — indigo-400  (≡ degree b6)
  9:  '#00b8db', // A   — cyan-500    (≡ degree 6)
  10: '#ad46ff', // A#  — purple-500  (≡ degree b7)
  11: '#ec003f', // B   — rose-600    (≡ degree 7)
};

/** Solid fills for SVG — matches DEGREE_COLORS (Tailwind v4 OKLCH palette, converted to sRGB hex). */
export const DEGREE_HEX: Record<string, string> = {
  '1': '#fe9a00', // amber-500
  b2:  '#f6339a', // pink-500
  '#1':'#f6339a',
  '2': '#00bba7', // teal-500
  b3:  '#00a63e', // green-600
  '#2':'#00a63e',
  '3': '#00d492', // emerald-400
  '4': '#ff6900', // orange-500
  b5:  '#fb2c36', // red-500
  '#4':'#fb2c36',
  '5': '#2b7fff', // blue-500
  b6:  '#7c86ff', // indigo-400
  '#5':'#7c86ff',
  '6': '#00b8db', // cyan-500
  b7:  '#ad46ff', // purple-500
  '#6':'#ad46ff',
  '7': '#ec003f', // rose-600
};
