import { describe, expect, it } from 'vitest';
import { findScale } from '../data/scaleHierarchy';
import {
  buildScaleFromHierarchy,
  buildScaleFromPickerKey,
  degreeSetsFromScale,
  scalePitchClassSet,
  scaleToHoverMode,
} from './catalogScale';

describe('catalog Scale model', () => {
  it('buildScaleFromPickerKey matches aeolian steps and label', () => {
    const s = buildScaleFromPickerKey('diatonic|church_modes|aeolian');
    expect(s.label).toMatch(/aeolian/i);
    expect([...s.steps]).toEqual([0, 2, 3, 5, 7, 8, 10]);
    expect(s.degrees[0]).toBe('1');
    expect(s.degreeCount).toBe(7);
  });

  it('degreeSetsFromScale loads minor pent active + defaultContext', () => {
    const sc = findScale('pentatonic', 'minor', 'minor_pent');
    const ref = { familyId: 'pentatonic', branchId: 'minor', scaleId: 'minor_pent' };
    const scale = buildScaleFromHierarchy(sc, ref);
    const { active, context } = degreeSetsFromScale(scale);
    expect(active).toEqual(new Set([0, 3, 5, 7, 10]));
    expect(context).toEqual(new Set([6]));
  });

  it('scaleToHoverMode returns mutable copies', () => {
    const s = buildScaleFromPickerKey('diatonic|church_modes|ionian');
    const h = scaleToHoverMode(s);
    expect(h.intervals).toEqual([...s.intervals]);
    expect(h.intervals).not.toBe(s.intervals as unknown as number[]);
  });

  it('scalePitchClassSet', () => {
    const s = buildScaleFromPickerKey('pentatonic|major|major_pent');
    expect(scalePitchClassSet(s)).toEqual(new Set(s.steps));
  });
});
