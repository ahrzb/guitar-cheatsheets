import { describe, expect, it } from 'vitest';
import { parseLilyPondishFragment, parseLilyPondishFragmentAsWritten } from './lilyPondish';

describe('parseLilyPondishFragment', () => {
  it('parses middle C and neighbors with quarter lengths', () => {
    expect(parseLilyPondishFragment("c'4 d'4 e'4")).toEqual([
      { beats: 1, midi: 60 },
      { beats: 1, midi: 62 },
      { beats: 1, midi: 64 },
    ]);
  });

  it('uses c without octave one octave below c’', () => {
    expect(parseLilyPondishFragment('c4')).toEqual([{ beats: 1, midi: 48 }]);
  });

  it('carries duration like LilyPond', () => {
    expect(parseLilyPondishFragment("c'8 d' e'")).toEqual([
      { beats: 0.5, midi: 60 },
      { beats: 0.5, midi: 62 },
      { beats: 0.5, midi: 64 },
    ]);
  });

  it('parses dotted quarters', () => {
    expect(parseLilyPondishFragment("c'4.")).toEqual([{ beats: 1.5, midi: 60 }]);
  });

  it('handles is / es / # / b / s (aes) accidentals', () => {
    expect(parseLilyPondishFragment("cis'4 des'4 fis'4 gis'4")).toEqual([
      { beats: 1, midi: 61 },
      { beats: 1, midi: 61 },
      { beats: 1, midi: 66 },
      { beats: 1, midi: 68 },
    ]);
    expect(parseLilyPondishFragment("c#'4 db'4")).toEqual([
      { beats: 1, midi: 61 },
      { beats: 1, midi: 61 },
    ]);
    expect(parseLilyPondishFragment("as'4")).toEqual([{ beats: 1, midi: 68 }]);
  });

  it('parses rests', () => {
    expect(parseLilyPondishFragment("c'4 r4")).toEqual([
      { beats: 1, midi: 60 },
      { beats: 1, midi: null },
    ]);
  });

  it('emits silent time for notes outside guitar range', () => {
    expect(parseLilyPondishFragment('c,,4')).toEqual([{ beats: 1, midi: null }]);
    expect(parseLilyPondishFragment(`c'''1`)).toEqual([{ beats: 4, midi: null }]);
  });

  it('parseLilyPondishFragmentAsWritten keeps literal MIDI for out-of-range notes', () => {
    expect(parseLilyPondishFragmentAsWritten('c,,4')).toEqual([{ beats: 1, midi: 24 }]);
    expect(parseLilyPondishFragmentAsWritten(`c'''1`)).toEqual([{ beats: 4, midi: 84 }]);
  });
});
