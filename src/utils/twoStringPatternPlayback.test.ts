import { describe, expect, it } from 'vitest';
import { DIATONIC_TWO_STRING_BASE_PATTERNS } from './scalePatternRelabel';
import { midisTwoStringPatternArpeggioLowStringFirst } from './twoStringPatternPlayback';

describe('midisTwoStringPatternArpeggioLowStringFirst', () => {
  it('Box 1 (aeolian): A minor, low string then high per column', () => {
    const pat = DIATONIC_TWO_STRING_BASE_PATTERNS[0]!;
    const s: [string[], string[]] = [
      [...(pat.strings[0] ?? [])],
      [...(pat.strings[1] ?? [])],
    ];
    const midis = midisTwoStringPatternArpeggioLowStringFirst(
      s,
      5,
      9,
      -1,
      4,
    );
    expect(midis).not.toBeNull();
    expect(midis).toEqual([45, 50, 47, 52, 48, 53]);
  });
});
