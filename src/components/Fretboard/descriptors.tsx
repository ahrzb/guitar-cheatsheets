import type { ReactNode } from 'react';

// ─── Public data-descriptor components ───────────────────────────────────────

export type NoteProps = {
  /**
   * The pitch of this note. Three formats accepted:
   *   - Pitch class:      `"E"`, `"F#"`, `"Bb"`   — no octave; fret inferred from window
   *   - Scientific pitch: `"E4"`, `"Bb2"`           — specific octave; visible in pitch+8 mode
   *   - MIDI integer:     `"64"`, `"40"`            — specific octave via MIDI number
   */
  note?: string;
  scaleDegree?: string;
  label?: string;
  /**
   * Fret position for this note.
   *
   * Interpretation depends on the parent `Fretboard` `frets` prop:
   *
   *   'relative' (default) — offset from `lowestFret`.
   *     fret=0  → the first visible fret (lowestFret)
   *     fret=1  → one fret higher
   *     fret=-1 → one fret lower (renders off-screen if below lowestFret)
   *     Use this for movable shapes; the numbers stay the same regardless of where on the neck you put the window.
   *
   *   'absolute' — actual neck fret number (0 = open/nut, 1 = 1st fret, …).
   *     Use this for open-position diagrams where the nut and specific fret numbers matter.
   *
   * If omitted and `note` or `scaleDegree` is given, the fret is inferred automatically
   * by finding the nearest occurrence within the visible window.
   */
  fret?: number;
  /**
   * Render as a secondary (ghost) dot — small dashed outline, no fill.
   * Use for notes from a parent scale/context that aren't part of the active shape.
   */
  secondary?: boolean;
  /**
   * Highlight this dot (e.g. during external playback). Adds a bright ring.
   * The parent toggles this prop as playback progresses.
   */
  highlight?: boolean;
  /**
   * Step index (0-based) in a `play="custom"` sequence.
   * HCV collects all dots with this prop set, sorts by value, and plays them in that order.
   * Only one dot per step index is played; if multiple share a value the first one wins.
   */
  playSeq?: number;
};

export function Note(_: NoteProps): null { return null; } // eslint-disable-line @typescript-eslint/no-unused-vars
// Stable displayName used for HMR-safe type checks (reference equality breaks on hot reload).
Note.displayName = 'HCV.Note';

export type StringProps = {
  tune: string;
  open?: boolean;
  children?: ReactNode;
};

function FretString(_: StringProps): null { return null; } // eslint-disable-line @typescript-eslint/no-unused-vars
FretString.displayName = 'HCV.String';
export { FretString as String };

// HMR-safe helpers: compare by displayName so reference identity never matters.
// eslint-disable-next-line react-refresh/only-export-components
export const isNote       = (t: unknown): boolean => typeof t === 'function' && (t as { displayName?: string }).displayName === 'HCV.Note';
// eslint-disable-next-line react-refresh/only-export-components
export const isFretString = (t: unknown): boolean => typeof t === 'function' && (t as { displayName?: string }).displayName === 'HCV.String';
