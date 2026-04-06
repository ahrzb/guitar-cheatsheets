/**
 * Modal rotation: same pitch-class collection, new root and interval spelling from tonic.
 * Next: treat 2nd scale degree as new root (−sorted[1] to intervals, +sorted[1] to tonic PC).
 * Prev: treat highest step as new “zero” anchor (−sorted[n−1] to intervals, −sorted[1] to tonic PC).
 *
 * @param {Set<number>} activeSet semitones 0–11 from current tonic, must include 0
 * @param {1 | -1} dir
 * @returns {{ steps: Set<number>, tonicDelta: number } | null} tonicDelta to add mod 12 to tonic pitch class
 */
export function rotateScaleMode(activeSet, dir) {
  const sorted = [...activeSet].sort((a, b) => a - b);
  if (sorted.length < 2) return null;

  const n = sorted.length;
  if (dir > 0) {
    const s = sorted[1];
    const steps = new Set(sorted.map((x) => (x - s + 12) % 12));
    return { steps, tonicDelta: s };
  }

  const s = sorted[n - 1];
  const steps = new Set(sorted.map((x) => (x - s + 12) % 12));
  return { steps, tonicDelta: -sorted[1] };
}

/**
 * Apply the same modal rotation to another interval set (e.g. context / “blue” tones)
 * using `activeSet` + `dir` to pick the semitone shift. If `activeSet` can’t rotate
 * ({@link rotateScaleMode} would return null), returns `intervalSet` unchanged.
 */
export function rotateIntervalSetWithActive(activeSet, intervalSet, dir) {
  const sorted = [...activeSet].sort((a, b) => a - b);
  if (sorted.length < 2) return new Set(intervalSet);
  const n = sorted.length;
  const shift = dir > 0 ? sorted[1] : sorted[n - 1];
  return new Set([...intervalSet].map((x) => (x - shift + 12) % 12));
}
