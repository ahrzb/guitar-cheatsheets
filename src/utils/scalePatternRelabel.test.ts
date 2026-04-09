import { describe, expect, it } from 'vitest';
import {
  PENTATONIC_TWO_STRING_BASE_PATTERNS,
  sortTwoStringPatternsByBottomLeftInView,
  twoStringPatternBottomLeftDegreeSemitone,
} from './scalePatternRelabel';

describe('sortTwoStringPatternsByBottomLeftInView', () => {
  it('orders pentatonic boxes by first bottom-string degree in the visible fret window', () => {
    const sorted = sortTwoStringPatternsByBottomLeftInView(
      [...PENTATONIC_TWO_STRING_BASE_PATTERNS],
      -1,
      3,
    );
    expect(sorted.map((p) => p.name)).toEqual(['Box 3', 'Box 4', 'Box 5', 'Box 1', 'Box 2']);
  });

  it('uses the same left-to-right bottom-string scan as the fretboard (minor pent Box 1)', () => {
    const box1 = PENTATONIC_TWO_STRING_BASE_PATTERNS[0]!;
    expect(twoStringPatternBottomLeftDegreeSemitone(box1, -1, 3)).toBe(7);
  });
});
