/**
 * Modal rotation of the interval pattern relative to a fixed tonic pitch.
 * Next: treat the 2nd scale degree as the new degree 1 in interval space (e.g. major → dorian).
 * Prev: treat the highest step as the new degree-1 anchor.
 *
 * `tonicDelta` is how much you would add to tonic pitch class to keep the same pitch-class set
 * on the fretboard; the Scales page does not apply it, so the root pitch stays fixed and the
 * highlighted notes change with the mode.
 */
export function rotateScaleMode(
  activeSet: Set<number>,
  dir: 1 | -1,
): { steps: Set<number>; tonicDelta: number } | null {
  const sorted = [...activeSet].sort((a, b) => a - b);
  if (sorted.length < 2) return null;

  const n = sorted.length;
  if (dir > 0) {
    const s = sorted[1]!;
    const steps = new Set(sorted.map((x) => (x - s + 12) % 12));
    return { steps, tonicDelta: s };
  }

  const s = sorted[n - 1]!;
  const steps = new Set(sorted.map((x) => (x - s + 12) % 12));
  return { steps, tonicDelta: -sorted[1]! };
}

/**
 * Apply the same modal rotation to another interval set (e.g. context / “blue” tones)
 * using `activeSet` + `dir` to pick the semitone shift.
 */
export function rotateIntervalSetWithActive(
  activeSet: Set<number>,
  intervalSet: Set<number>,
  dir: 1 | -1,
): Set<number> {
  const sorted = [...activeSet].sort((a, b) => a - b);
  if (sorted.length < 2) return new Set(intervalSet);
  const n = sorted.length;
  const shift = dir > 0 ? sorted[1]! : sorted[n - 1]!;
  return new Set([...intervalSet].map((x) => (x - shift + 12) % 12));
}
