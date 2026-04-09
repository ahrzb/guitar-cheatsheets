import { describe, expect, it } from 'vitest';
import { isPhraseWithinGuitarRange } from './guitarPhrase';

describe('isPhraseWithinGuitarRange', () => {
  it('accepts notes inside the guitar MIDI window', () => {
    expect(isPhraseWithinGuitarRange("e'4 g'4")).toBe(true);
    expect(
      isPhraseWithinGuitarRange([
        { midi: 52, beats: 1 },
        { midi: 64, beats: 1 },
      ]),
    ).toBe(true);
  });

  it('rejects Lily strings with notes below or above the window', () => {
    expect(isPhraseWithinGuitarRange('e,,1')).toBe(false);
    expect(isPhraseWithinGuitarRange(`e'''1`)).toBe(false);
  });

  it('rejects MIDI arrays with any note outside range', () => {
    expect(isPhraseWithinGuitarRange([{ midi: 28, beats: 1 }])).toBe(false);
    expect(
      isPhraseWithinGuitarRange([
        { midi: 60, beats: 1 },
        { midi: 90, beats: 1 },
      ]),
    ).toBe(false);
  });

  it('returns false for invalid Lily', () => {
    expect(isPhraseWithinGuitarRange('xyz')).toBe(false);
  });
});
