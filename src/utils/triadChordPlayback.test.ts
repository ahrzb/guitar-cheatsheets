import { describe, expect, it } from 'vitest';
import {
  triadPlaybackMidis,
  triadPlaybackStepsLowStringFirst,
  triadVoicingMidisRaw,
} from './triadChordPlayback';
import { layoutRootPositionADG, rootPositionTones } from './voicingADG';

describe('triadChordPlayback', () => {
  it('matches standard tuning MIDI for A·D·G major root position', () => {
    const layout = layoutRootPositionADG({
      tones: rootPositionTones([0, 4, 7], ['1', '3', '5']),
    });
    const chord = {
      name: 'Root pos.',
      frets: layout.frets,
      labels: layout.labels,
      displayStrings: [1, 2, 3] as const,
      centered: true,
    };
    expect(triadVoicingMidisRaw(chord)).toEqual([49, 53, 56]);
    expect(triadPlaybackMidis(chord)).toEqual([49, 53, 56]);
    expect(triadPlaybackStepsLowStringFirst(chord)).toEqual([
      { stringIdx: 1, midi: 49 },
      { stringIdx: 2, midi: 53 },
      { stringIdx: 3, midi: 56 },
    ]);
  });
});
