import { describe, expect, it } from 'vitest';
import { rotateIntervalSetWithActive, rotateScaleMode } from './rotateScaleMode';

describe('rotateScaleMode', () => {
  const major = new Set([0, 2, 4, 5, 7, 9, 11]);

  it('next from major is dorian-ish spelling (rotate by M2)', () => {
    const r = rotateScaleMode(major, 1);
    expect(r).not.toBeNull();
    expect([...r!.steps].sort((a, b) => a - b)).toEqual([0, 2, 3, 5, 7, 9, 10]);
    expect(r!.tonicDelta).toBe(2);
  });

  it('prev from major is locrian spelling', () => {
    const r = rotateScaleMode(major, -1);
    expect(r).not.toBeNull();
    expect([...r!.steps].sort((a, b) => a - b)).toEqual([0, 1, 3, 5, 6, 8, 10]);
    expect(r!.tonicDelta).toBe(-2);
  });

  it('cycles back after seven nexts', () => {
    let s = major;
    let tonic = 0;
    for (let i = 0; i < 7; i++) {
      const r = rotateScaleMode(s, 1);
      expect(r).not.toBeNull();
      s = r!.steps;
      tonic = (tonic + r!.tonicDelta + 144) % 12;
    }
    expect(s.has(0) && [...s].length).toBe(7);
    expect([...s].sort((a, b) => a - b)).toEqual([...major].sort((a, b) => a - b));
    expect(tonic).toBe(0);
  });

  it('rotateIntervalSetWithActive matches mode shift of active', () => {
    const majorSet = new Set([0, 2, 4, 5, 7, 9, 11]);
    const ctx = new Set([6]);
    const nextCtx = rotateIntervalSetWithActive(majorSet, ctx, 1);
    expect([...nextCtx].sort((a, b) => a - b)).toEqual([4]);
  });
});
