/**
 * Transforms a pattern designed for a 5-semitone string pair into the
 * equivalent shape for a 4-semitone pair (e.g. G-B strings).
 *
 * Because the upper string is 1 semitone closer than expected, every note on
 * string[0] must be played 1 fret higher to produce the same pitch. The
 * strikeFret is placed at fret 0 to mark where the "kink" is visible.
 */
export type WarpablePattern = {
  name?: string;
  strings: [string[], string[]];
  showWarp?: boolean;
  minFret?: number | null;
  maxFret?: number | null;
};

export function warpPattern<T extends WarpablePattern>(pattern: T) {
  const { strings, showWarp: _w, minFret: _min, maxFret: _max, ...rest } = pattern;

  const zeroIndex = strings[0].findIndex((_, i) =>
    [0, 1].every((si) => {
      const cell = strings[si]?.[i];
      return !(cell?.startsWith('[') && cell?.endsWith(']'));
    }),
  );

  const fretMap: Record<number, [string, string]> = {};

  const set = (fret: number, stringIdx: 0 | 1, cell: string) => {
    if (!fretMap[fret]) fretMap[fret] = ['.', '.'];
    fretMap[fret][stringIdx] = cell;
  };

  strings[0].forEach((cell, i) => set(i - zeroIndex + 1, 0, cell));
  strings[1].forEach((cell, i) => set(i - zeroIndex, 1, cell));

  const frets = Object.keys(fretMap)
    .map(Number)
    .sort((a, b) => a - b);
  const lo = frets[0]!;
  const hi = frets[frets.length - 1]!;

  const newStrings: [string[], string[]] = [[], []];
  for (let f = lo; f <= hi; f++) {
    newStrings[0].push(fretMap[f]?.[0] ?? '.');
    newStrings[1].push(fretMap[f]?.[1] ?? '.');
  }

  return { ...rest, strings: newStrings, showWarp: true as const };
}
