import { describe, expect, it } from 'vitest';
import { parseScaleSearchCommand } from './scaleSearchCommand';

describe('parseScaleSearchCommand', () => {
  it('returns plain search when no leading note', () => {
    expect(parseScaleSearchCommand('dorian')).toEqual({
      tonicPitchClass: null,
      tonicLabel: null,
      scaleSearchQuery: 'dorian',
    });
    expect(parseScaleSearchCommand('harmonic minor')).toEqual({
      tonicPitchClass: null,
      tonicLabel: null,
      scaleSearchQuery: 'harmonic minor',
    });
  });

  it('does not treat scale names starting with A–G as a tonic (no accidental, no space)', () => {
    expect(parseScaleSearchCommand('dorian').tonicPitchClass).toBeNull();
    expect(parseScaleSearchCommand('lydian').tonicPitchClass).toBeNull();
  });

  it('maps lone pitch to major (Ionian) search', () => {
    expect(parseScaleSearchCommand('F#')).toMatchObject({
      tonicPitchClass: 6,
      tonicLabel: 'F#',
      scaleSearchQuery: 'ionian major',
    });
    expect(parseScaleSearchCommand('Bb')).toMatchObject({
      tonicPitchClass: 10,
      tonicLabel: 'Bb',
      scaleSearchQuery: 'ionian major',
    });
  });

  it('maps trailing m / min / minor to natural minor', () => {
    expect(parseScaleSearchCommand('F#m')).toMatchObject({
      tonicPitchClass: 6,
      tonicLabel: 'F#',
      scaleSearchQuery: 'aeolian natural minor',
    });
    expect(parseScaleSearchCommand('Am')).toMatchObject({
      tonicPitchClass: 9,
      tonicLabel: 'A',
      scaleSearchQuery: 'aeolian natural minor',
    });
    expect(parseScaleSearchCommand('Eb minor')).toMatchObject({
      tonicPitchClass: 3,
      tonicLabel: 'Eb',
      scaleSearchQuery: 'aeolian natural minor',
    });
  });

  it('maps maj / major after pitch to Ionian search', () => {
    expect(parseScaleSearchCommand('G maj')).toMatchObject({
      tonicPitchClass: 7,
      tonicLabel: 'G',
      scaleSearchQuery: 'ionian major',
    });
  });

  it('uses remaining text as scale search', () => {
    expect(parseScaleSearchCommand('C dorian')).toMatchObject({
      tonicPitchClass: 0,
      tonicLabel: 'C',
      scaleSearchQuery: 'dorian',
    });
    expect(parseScaleSearchCommand('A♭ mixolydian')).toMatchObject({
      tonicPitchClass: 8,
      tonicLabel: 'Ab',
      scaleSearchQuery: 'mixolydian',
    });
  });
});
