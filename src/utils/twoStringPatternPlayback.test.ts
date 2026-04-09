import { describe, expect, it } from 'vitest';
import { DIATONIC_TWO_STRING_BASE_PATTERNS } from './scalePatternRelabel';
import { midisTwoStringPatternArpeggioRowWise } from './twoStringPatternPlayback';

describe('midisTwoStringPatternArpeggioRowWise', () => {
  it('Box 1 (aeolian): A minor, bottom row L→R then top row L→R — prefers mid-register open-string', () => {
    const pat = DIATONIC_TWO_STRING_BASE_PATTERNS[0]!;
    const s: [string[], string[]] = [
      [...(pat.strings[0] ?? [])],
      [...(pat.strings[1] ?? [])],
    ];
    const midis = midisTwoStringPatternArpeggioRowWise(
      s,
      5,
      9,
      -1,
      4,
    );
    expect(midis).not.toBeNull();
    expect(midis).toEqual([57, 59, 60, 62, 64, 65]);
  });
});
