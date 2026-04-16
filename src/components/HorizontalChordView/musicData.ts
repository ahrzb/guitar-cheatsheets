// ─── Scale definitions ────────────────────────────────────────────────────────

export const SCALES: Record<string, { intervals: readonly number[]; degrees: readonly string[] }> = {
  major:        { intervals: [0,2,4,5,7,9,11],  degrees: ['1','2','3','4','5','6','7'] },
  naturalMinor: { intervals: [0,2,3,5,7,8,10],  degrees: ['1','2','b3','4','5','b6','b7'] },
  dorian:       { intervals: [0,2,3,5,7,9,10],  degrees: ['1','2','b3','4','5','6','b7'] },
  phrygian:     { intervals: [0,1,3,5,7,8,10],  degrees: ['1','b2','b3','4','5','b6','b7'] },
  lydian:       { intervals: [0,2,4,6,7,9,11],  degrees: ['1','2','3','#4','5','6','7'] },
  mixolydian:   { intervals: [0,2,4,5,7,9,10],  degrees: ['1','2','3','4','5','6','b7'] },
  locrian:      { intervals: [0,1,3,5,6,8,10],  degrees: ['1','b2','b3','4','b5','b6','b7'] },
};

// ─── Chord quality definitions ────────────────────────────────────────────────

export const CHORD_QUALITIES: Record<string, { intervals: readonly number[]; degrees: readonly string[] }> = {
  major:  { intervals: [0, 4, 7],      degrees: ['1', '3', '5'] },
  minor:  { intervals: [0, 3, 7],      degrees: ['1', 'b3', '5'] },
  dim:    { intervals: [0, 3, 6],      degrees: ['1', 'b3', 'b5'] },
  aug:    { intervals: [0, 4, 8],      degrees: ['1', '3', '#5'] },
  dom7:   { intervals: [0, 4, 7, 10],  degrees: ['1', '3', '5', 'b7'] },
  maj7:   { intervals: [0, 4, 7, 11],  degrees: ['1', '3', '5', '7'] },
  min7:   { intervals: [0, 3, 7, 10],  degrees: ['1', 'b3', '5', 'b7'] },
  dim7:   { intervals: [0, 3, 6, 9],   degrees: ['1', 'b3', 'b5', 'bb7'] },
  hdim7:  { intervals: [0, 3, 6, 10],  degrees: ['1', 'b3', 'b5', 'b7'] },
  sus2:   { intervals: [0, 2, 7],      degrees: ['1', '2', '5'] },
  sus4:   { intervals: [0, 5, 7],      degrees: ['1', '4', '5'] },
};

// ─── Interval name map ────────────────────────────────────────────────────────

export const SEMITONE_TO_INTERVAL: Record<number, string> = {
  0: 'R',  1: 'm2', 2: 'M2', 3: 'm3', 4: 'M3',
  5: 'P4', 6: 'TT', 7: 'P5', 8: 'm6', 9: 'M6',
  10: 'm7', 11: 'M7',
};

// ─── Standard guitar tuning ───────────────────────────────────────────────────

/** Open-string MIDI values for standard guitar tuning. Lowercase 'e' = high e (E4). */
export const STANDARD_OPEN_MIDI: Record<string, number> = {
  'E': 40, 'A': 45, 'D': 50, 'G': 55, 'B': 59, 'e': 64,
};

export const PLAY_BPM        = 88;
export const PLAY_NOTE_BEATS = 0.45;
export const PLAY_GAP_BEATS  = 0.06;
export const CHORD_BEATS     = 1.5;
