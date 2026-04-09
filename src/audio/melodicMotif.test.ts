import { describe, expect, it } from 'vitest';
import {
  earTrainingReferenceMidi,
  generateMelodicMotif,
  generateScaleMotif,
  highestMidiWithPitchClassAtOrBelow,
  midisForScaleArpeggio,
  midisForScaleOnGuitar,
  motifLengthInBeats,
  motifPitchesMatchMidis,
} from './melodicMotif';
import { ELECTRIC_GUITAR_HIGH_MIDI, ELECTRIC_GUITAR_LOW_MIDI } from './electricGuitar';

describe('generateMelodicMotif', () => {
  it('keeps notes within range and requested count', () => {
    const m = generateMelodicMotif({ noteCount: 5, lowMidi: 60, highMidi: 72 });
    expect(m.notes).toHaveLength(5);
    for (const n of m.notes) {
      expect(n.midi).toBeGreaterThanOrEqual(60);
      expect(n.midi).toBeLessThanOrEqual(72);
      expect(n.beats).toBe(1);
    }
    expect(motifLengthInBeats(m)).toBeGreaterThan(0);
  });

  it('defaults to guitar MIDI bounds', () => {
    const m = generateMelodicMotif({ noteCount: 3 });
    for (const n of m.notes) {
      expect(n.midi).toBeGreaterThanOrEqual(ELECTRIC_GUITAR_LOW_MIDI);
      expect(n.midi).toBeLessThanOrEqual(ELECTRIC_GUITAR_HIGH_MIDI);
    }
  });
});

describe('midisForScaleArpeggio', () => {
  it('defaults to fourth-register voicing (subdominant anchored near mid guitar)', () => {
    expect(midisForScaleArpeggio(9, [0, 4, 7], 40, 76)).toEqual([57, 61, 64]);
    expect(midisForScaleArpeggio(0, [0, 2, 4], 48, 72)).toEqual([60, 62, 64]);
  });

  it('rootLowest crawls from lowest tonic in range (legacy)', () => {
    expect(midisForScaleArpeggio(9, [0, 4, 7], 40, 76, 'rootLowest')).toEqual([45, 49, 52]);
    expect(midisForScaleArpeggio(0, [0, 2, 4], 48, 72, 'rootLowest')).toEqual([48, 50, 52]);
  });
});

describe('highestMidiWithPitchClassAtOrBelow', () => {
  it('picks highest A at or below ceiling', () => {
    expect(highestMidiWithPitchClassAtOrBelow(9, 57, 40, 76)).toBe(57);
    expect(highestMidiWithPitchClassAtOrBelow(9, 56, 40, 76)).toBe(45);
  });
});

describe('earTrainingReferenceMidi', () => {
  it('uses lowest tonic when there is no phrase', () => {
    expect(earTrainingReferenceMidi(9, null, 52, 64)).toBe(57);
  });
  it('uses highest tonic ≤ phrase min', () => {
    const motif = { notes: [{ midi: 60, beats: 1 }, { midi: 64, beats: 1 }] };
    expect(earTrainingReferenceMidi(0, motif, 52, 72)).toBe(60);
  });
});

describe('midisForScaleOnGuitar', () => {
  it('lists diatonic C major PCs in MIDI range', () => {
    const midis = midisForScaleOnGuitar(0, [0, 2, 4, 5, 7, 9, 11], 60, 72);
    expect(midis).toContain(60);
    expect(midis).toContain(64);
    expect(midis).not.toContain(61);
  });
});

describe('generateScaleMotif', () => {
  it('uses only scale tones — four quarter notes', () => {
    const steps = [0, 2, 4, 5, 7, 9, 11];
    const allowed = new Set(midisForScaleOnGuitar(9, steps, 40, 76));
    for (let i = 0; i < 20; i++) {
      const m = generateScaleMotif({ rootPc: 9, scaleSteps: steps });
      expect(m.notes).toHaveLength(4);
      for (const n of m.notes) {
        expect(allowed.has(n.midi)).toBe(true);
        expect(n.beats).toBe(1);
      }
    }
  });
});

describe('motifPitchesMatchMidis', () => {
  it('compares pitch sequences only', () => {
    const motif = { notes: [{ midi: 60, beats: 1 }, { midi: 64, beats: 0.5 }] };
    expect(motifPitchesMatchMidis(motif, [60, 64])).toBe(true);
    expect(motifPitchesMatchMidis(motif, [60, 65])).toBe(false);
    expect(motifPitchesMatchMidis(motif, [60])).toBe(false);
    expect(motifPitchesMatchMidis({ notes: [] }, [])).toBe(false);
  });
});
