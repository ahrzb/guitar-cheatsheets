import { describe, expect, it } from 'vitest';
import { degreeHexForMidi, degreeSymbolForMidi, intervalToDegreeMap } from './earTrainingDegree';

describe('intervalToDegreeMap', () => {
  it('maps major-scale steps', () => {
    const m = intervalToDegreeMap([0, 2, 4, 5, 7, 9, 11]);
    expect(m[0]).toBe('1');
    expect(m[7]).toBe('5');
  });
});

describe('degreeSymbolForMidi / degreeHexForMidi', () => {
  const major = intervalToDegreeMap([0, 2, 4, 5, 7, 9, 11]);
  it('resolves C major degrees', () => {
    expect(degreeSymbolForMidi(0, 60, major)).toBe('1');
    expect(degreeSymbolForMidi(0, 64, major)).toBe('3');
    expect(degreeHexForMidi(0, 64, major)).toBe('#34d399');
  });
});
