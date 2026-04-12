import { describe, expect, it } from 'vitest';
import { midiToScientificNote, parseNoteToPitchClass, parseScientificNoteToMidi } from './noteLabel';

describe('parseScientificNoteToMidi / midiToScientificNote', () => {
  it('round-trips common spellings', () => {
    expect(parseScientificNoteToMidi('E3')).toBe(52);
    expect(parseScientificNoteToMidi('Eb4')).toBe(63);
    expect(midiToScientificNote(60)).toBe('C4');
  });

  it('rejects garbage', () => {
    expect(parseScientificNoteToMidi('')).toBeNull();
    expect(parseScientificNoteToMidi('H3')).toBeNull();
  });
});

describe('parseNoteToPitchClass', () => {
  it('parses pitch-class names without octave', () => {
    expect(parseNoteToPitchClass('E')).toBe(4);
    expect(parseNoteToPitchClass('Eb')).toBe(3);
    expect(parseNoteToPitchClass('F#')).toBe(6);
    expect(parseNoteToPitchClass('Bb')).toBe(10);
  });

  it('ignores octave for scientific spellings', () => {
    expect(parseNoteToPitchClass('E3')).toBe(4);
    expect(parseNoteToPitchClass('E5')).toBe(4);
    expect(parseNoteToPitchClass('Eb4')).toBe(3);
  });

  it('rejects garbage', () => {
    expect(parseNoteToPitchClass('')).toBeNull();
    expect(parseNoteToPitchClass('H')).toBeNull();
    expect(parseNoteToPitchClass('nope')).toBeNull();
  });
});
