import { describe, it, expect } from 'vitest';
import {
  layoutRootPositionADG,
  layoutVoicingADG,
  rootPositionTones,
  rotateVoicingLeft,
} from './voicingADG';

/**
 * Goldens use default rules: minFret=1, min span, then lowest anchor a, then smallest octave lifts.
 */
describe('layoutRootPositionADG', () => {
  it('matches movable root-position triads where anchor is unique', () => {
    const major = layoutRootPositionADG({
      tones: rootPositionTones([0, 4, 7], ['1', '3', '5']),
    });
    expect(major.frets).toEqual(['x', 4, 3, 1, 'x', 'x']);

    const minor = layoutRootPositionADG({
      tones: rootPositionTones([0, 3, 7], ['1', 'b3', '5']),
    });
    expect(minor.frets).toEqual(['x', 4, 2, 1, 'x', 'x']);

    const dim = layoutRootPositionADG({
      tones: rootPositionTones([0, 3, 6], ['1', 'b3', 'b5']),
    });
    expect(dim.frets).toEqual(['x', 5, 3, 1, 'x', 'x']);
  });

  it('resolves span ties with lowest anchor (may differ from older handwritten charts)', () => {
    const aug = layoutRootPositionADG({
      tones: rootPositionTones([0, 4, 8], ['1', '3', '#5']),
    });
    expect(aug.frets).toEqual(['x', 3, 2, 1, 'x', 'x']);

    const sus2 = layoutRootPositionADG({
      tones: rootPositionTones([0, 2, 7], ['1', '2', '5']),
    });
    expect(sus2.frets).toEqual(['x', 4, 1, 1, 'x', 'x']);

    const sus4 = layoutRootPositionADG({
      tones: rootPositionTones([0, 5, 7], ['1', '4', '5']),
    });
    expect(sus4.frets).toEqual(['x', 4, 4, 1, 'x', 'x']);

    const dom = layoutRootPositionADG({
      tones: rootPositionTones([0, 4, 10], ['1', '3', 'b7']),
    });
    expect(dom.frets).toEqual(['x', 2, 1, 2, 'x', 'x']);
  });

  it('uses octave shift on G for 1–5–2 (compact span)', () => {
    const pow = layoutRootPositionADG({
      tones: [
        { semitones: 0, label: '1' },
        { semitones: 7, label: '5' },
        { semitones: 2, label: '2' },
      ],
    });
    expect(pow.frets).toEqual(['x', 1, 3, 5, 'x', 'x']);
  });

  it('returns chord labels on A·D·G', () => {
    const { labels } = layoutRootPositionADG({
      tones: rootPositionTones([0, 4, 7], ['1', '3', '5']),
    });
    expect(labels).toEqual([null, '1', '3', '5', null, null]);
  });
});

describe('inversions (rotateVoicingLeft + layoutVoicingADG)', () => {
  it('major triad 1st / 2nd inversion fingerings', () => {
    const root = rootPositionTones([0, 4, 7], ['1', '3', '5']);
    const inv1 = rotateVoicingLeft(root);
    const inv2 = rotateVoicingLeft(inv1);
    expect(inv1.map((t) => t.label)).toEqual(['3', '5', '1']);
    expect(layoutVoicingADG({ tones: inv1 }).frets).toEqual(['x', 3, 1, 1, 'x', 'x']);
    expect(layoutVoicingADG({ tones: inv2 }).frets).toEqual(['x', 2, 2, 1, 'x', 'x']);
  });
});
