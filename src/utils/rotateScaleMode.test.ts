import { describe, expect, it } from 'vitest';
import { rotateIntervalSetWithActive, rotateScaleMode } from './rotateScaleMode';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Pitch-class set produced by placing `intervals` on top of `tonic`. */
function pitchClasses(tonic: number, intervals: Set<number>): Set<number> {
  return new Set([...intervals].map((iv) => (tonic + iv) % 12));
}

function sorted(s: Set<number>): number[] {
  return [...s].sort((a, b) => a - b);
}

// ─── Scale fixtures ───────────────────────────────────────────────────────────

// All seven diatonic modes (intervals relative to their own root)
const IONIAN      = new Set([0, 2, 4, 5, 7, 9, 11]);
const DORIAN      = new Set([0, 2, 3, 5, 7, 9, 10]);
const PHRYGIAN    = new Set([0, 1, 3, 5, 7, 8, 10]);
const LYDIAN      = new Set([0, 2, 4, 6, 7, 9, 11]);
const MIXOLYDIAN  = new Set([0, 2, 4, 5, 7, 9, 10]);
const AEOLIAN     = new Set([0, 2, 3, 5, 7, 8, 10]);
const LOCRIAN     = new Set([0, 1, 3, 5, 6, 8, 10]);

const MINOR_PENT  = new Set([0, 3, 5, 7, 10]);
const MAJOR_PENT  = new Set([0, 2, 4, 7, 9]);

// ─── rotateScaleMode — forward ────────────────────────────────────────────────

describe('rotateScaleMode forward (dir=1)', () => {
  it('major → dorian: correct intervals', () => {
    const r = rotateScaleMode(IONIAN, 1)!;
    expect(sorted(r.steps)).toEqual([0, 2, 3, 5, 7, 9, 10]);
  });

  it('major → dorian: tonicDelta = 2 (up a whole step)', () => {
    const r = rotateScaleMode(IONIAN, 1)!;
    expect(r.tonicDelta).toBe(2);
  });

  it('dorian → phrygian: correct intervals', () => {
    const r = rotateScaleMode(DORIAN, 1)!;
    expect(sorted(r.steps)).toEqual([0, 1, 3, 5, 7, 8, 10]);
  });

  it('dorian → phrygian: tonicDelta = 2', () => {
    expect(rotateScaleMode(DORIAN, 1)!.tonicDelta).toBe(2);
  });

  it('locrian → ionian: correct intervals', () => {
    const r = rotateScaleMode(LOCRIAN, 1)!;
    expect(sorted(r.steps)).toEqual([0, 2, 4, 5, 7, 9, 11]);
  });

  it('locrian → ionian: tonicDelta = 1 (up a semitone)', () => {
    expect(rotateScaleMode(LOCRIAN, 1)!.tonicDelta).toBe(1);
  });

  it('returns null for a single-note set', () => {
    expect(rotateScaleMode(new Set([0]), 1)).toBeNull();
  });
});

// ─── rotateScaleMode — backward ───────────────────────────────────────────────

describe('rotateScaleMode backward (dir=-1)', () => {
  it('major → locrian: correct intervals', () => {
    const r = rotateScaleMode(IONIAN, -1)!;
    expect(sorted(r.steps)).toEqual([0, 1, 3, 5, 6, 8, 10]);
  });

  it('major → locrian: tonicDelta = 11 (up to B, not Bb)', () => {
    // Previously buggy: returned -2 (= Bb) instead of 11 (= B).
    // Backward from C major treats the 7th degree (B = semitone 11) as new root.
    expect(rotateScaleMode(IONIAN, -1)!.tonicDelta).toBe(11);
  });

  it('aeolian → mixolydian: correct intervals', () => {
    const r = rotateScaleMode(AEOLIAN, -1)!;
    expect(sorted(r.steps)).toEqual([0, 2, 4, 5, 7, 9, 10]);
  });

  it('aeolian → mixolydian: tonicDelta = 10 (A → G)', () => {
    expect(rotateScaleMode(AEOLIAN, -1)!.tonicDelta).toBe(10);
  });

  it('phrygian → dorian: tonicDelta = 10 (phrygian 7th = semitone 10)', () => {
    expect(rotateScaleMode(PHRYGIAN, -1)!.tonicDelta).toBe(10);
  });

  it('dorian → ionian: tonicDelta = 10', () => {
    expect(rotateScaleMode(DORIAN, -1)!.tonicDelta).toBe(10);
  });

  it('ionian forward then backward returns original scale', () => {
    const fwd = rotateScaleMode(IONIAN, 1)!;
    const back = rotateScaleMode(fwd.steps, -1)!;
    expect(sorted(back.steps)).toEqual(sorted(IONIAN));
  });
});

// ─── Parallel rotation invariant ─────────────────────────────────────────────
//
// The whole point of tonicDelta: after applying it to the tonic, the set of
// sounding pitch classes must be identical to the original.

describe('parallel rotation: pitch-class set is preserved', () => {
  const TONICS = [0, 2, 5, 7, 9]; // C, D, F, G, A

  for (const [name, scale] of [
    ['ionian',     IONIAN],
    ['dorian',     DORIAN],
    ['phrygian',   PHRYGIAN],
    ['lydian',     LYDIAN],
    ['mixolydian', MIXOLYDIAN],
    ['aeolian',    AEOLIAN],
    ['locrian',    LOCRIAN],
  ] as const) {
    for (const tonic of TONICS) {
      it(`forward ${name} tonic=${tonic}: same pitch classes after tonic shift`, () => {
        const r = rotateScaleMode(scale, 1)!;
        const newTonic = (tonic + r.tonicDelta + 120) % 12;
        expect(pitchClasses(newTonic, r.steps)).toEqual(pitchClasses(tonic, scale));
      });

      it(`backward ${name} tonic=${tonic}: same pitch classes after tonic shift`, () => {
        const r = rotateScaleMode(scale, -1)!;
        const newTonic = (tonic + r.tonicDelta + 120) % 12;
        expect(pitchClasses(newTonic, r.steps)).toEqual(pitchClasses(tonic, scale));
      });
    }
  }
});

// ─── Full rotation cycles ─────────────────────────────────────────────────────

describe('full rotation cycles', () => {
  it('7 forward rotations return to ionian intervals', () => {
    let s = IONIAN;
    for (let i = 0; i < 7; i++) s = rotateScaleMode(s, 1)!.steps;
    expect(sorted(s)).toEqual(sorted(IONIAN));
  });

  it('7 backward rotations return to ionian intervals', () => {
    let s = IONIAN;
    for (let i = 0; i < 7; i++) s = rotateScaleMode(s, -1)!.steps;
    expect(sorted(s)).toEqual(sorted(IONIAN));
  });

  it('7 forward tonic deltas sum to 12 (one full octave)', () => {
    let s = IONIAN;
    let totalDelta = 0;
    for (let i = 0; i < 7; i++) {
      const r = rotateScaleMode(s, 1)!;
      totalDelta += r.tonicDelta;
      s = r.steps;
    }
    expect(totalDelta % 12).toBe(0);
    expect(totalDelta).toBe(12); // each step ∈ {1,2} and they sum to an octave
  });

  it('7 backward tonic deltas sum to 12 mod 12 (i.e. 84 = 7*12)', () => {
    let s = IONIAN;
    let totalDelta = 0;
    for (let i = 0; i < 7; i++) {
      const r = rotateScaleMode(s, -1)!;
      totalDelta += r.tonicDelta;
      s = r.steps;
    }
    expect(totalDelta % 12).toBe(0);
  });

  it('5 forward rotations cycle minor pentatonic back', () => {
    let s = MINOR_PENT;
    for (let i = 0; i < 5; i++) s = rotateScaleMode(s, 1)!.steps;
    expect(sorted(s)).toEqual(sorted(MINOR_PENT));
  });

  it('5 backward rotations cycle minor pentatonic back', () => {
    let s = MINOR_PENT;
    for (let i = 0; i < 5; i++) s = rotateScaleMode(s, -1)!.steps;
    expect(sorted(s)).toEqual(sorted(MINOR_PENT));
  });
});

// ─── Pentatonic rotations ─────────────────────────────────────────────────────

describe('pentatonic rotations', () => {
  it('minor pent forward → major pent intervals', () => {
    const r = rotateScaleMode(MINOR_PENT, 1)!;
    expect(sorted(r.steps)).toEqual([0, 2, 4, 7, 9]);
  });

  it('minor pent forward: tonicDelta = 3 (up a minor third)', () => {
    expect(rotateScaleMode(MINOR_PENT, 1)!.tonicDelta).toBe(3);
  });

  it('major pent backward → minor pent intervals', () => {
    const r = rotateScaleMode(MAJOR_PENT, -1)!;
    expect(sorted(r.steps)).toEqual([0, 3, 5, 7, 10]);
  });

  it('parallel rotation preserves pitch classes for pentatonic (forward)', () => {
    const tonic = 9; // A
    const r = rotateScaleMode(MINOR_PENT, 1)!;
    const newTonic = (tonic + r.tonicDelta) % 12;
    expect(pitchClasses(newTonic, r.steps)).toEqual(pitchClasses(tonic, MINOR_PENT));
  });

  it('parallel rotation preserves pitch classes for pentatonic (backward)', () => {
    const tonic = 9; // A
    const r = rotateScaleMode(MINOR_PENT, -1)!;
    const newTonic = (tonic + r.tonicDelta + 120) % 12;
    expect(pitchClasses(newTonic, r.steps)).toEqual(pitchClasses(tonic, MINOR_PENT));
  });
});

// ─── rotateIntervalSetWithActive ──────────────────────────────────────────────

describe('rotateIntervalSetWithActive', () => {
  it('applies same shift as the active rotation (forward)', () => {
    const active = IONIAN;
    const ctx = new Set([6]); // tritone — a chromatic note
    const shifted = rotateIntervalSetWithActive(active, ctx, 1);
    // forward shift = sorted(active)[1] = 2; 6-2=4
    expect(sorted(shifted)).toEqual([4]);
  });

  it('applies same shift as the active rotation (backward)', () => {
    const active = IONIAN;
    const ctx = new Set([6]);
    const shifted = rotateIntervalSetWithActive(active, ctx, -1);
    // backward shift = sorted(active)[n-1] = 11; (6-11+12)%12 = 7
    expect(sorted(shifted)).toEqual([7]);
  });

  it('returns unchanged set for single-note active (no-op)', () => {
    const ctx = new Set([3, 6]);
    const result = rotateIntervalSetWithActive(new Set([0]), ctx, 1);
    expect(sorted(result)).toEqual(sorted(ctx));
  });

  it('empty context stays empty', () => {
    const result = rotateIntervalSetWithActive(IONIAN, new Set(), 1);
    expect(result.size).toBe(0);
  });

  it('forward then backward is identity on context', () => {
    const ctx = new Set([1, 4, 6, 10]);
    const fwd  = rotateIntervalSetWithActive(IONIAN, ctx, 1);
    const back = rotateIntervalSetWithActive(DORIAN, fwd, -1);
    expect(sorted(back)).toEqual(sorted(ctx));
  });
});
