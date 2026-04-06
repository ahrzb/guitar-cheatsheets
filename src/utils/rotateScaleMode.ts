/**
 * Modal rotation: same pitch-class collection, new root and interval spelling from tonic.
 * Next: treat 2nd scale degree as new root (−sorted[1] to intervals, +sorted[1] to tonic PC).
 * Prev: treat highest step as new “zero” anchor (−sorted[n−1] to intervals, −sorted[1] to tonic PC).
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
