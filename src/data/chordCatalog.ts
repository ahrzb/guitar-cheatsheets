// ─── Chord catalog ────────────────────────────────────────────────────────────

export type FlatChordOption = {
  /** Stable ID, e.g. "maj", "min7". */
  value:      string;
  /** Display group in the combobox list. */
  groupLabel: string;
  /** Full quality name, e.g. "Major 7th". */
  label:      string;
  /** Short suffix appended to the root note name, e.g. "m", "Δ7", "". */
  suffix:     string;
  /** Normalized, space-joined search text including aliases. */
  searchText: string;
  /** Semitone intervals from root (always starts with 0). */
  steps:      number[];
};

// ── Raw catalog (searchText added below) ────────────────────────────────────

type RawEntry = Omit<FlatChordOption, 'searchText'> & { aliases: string[] };

const RAW: RawEntry[] = [
  // ── Triads ────────────────────────────────────────────────────────────────
  {
    value: 'maj',   groupLabel: 'Triads', label: 'Major',            suffix: '',
    steps: [0, 4, 7],
    aliases: ['major', 'M', 'ionian'],
  },
  {
    value: 'min',   groupLabel: 'Triads', label: 'Minor',            suffix: 'm',
    steps: [0, 3, 7],
    aliases: ['minor', 'aeolian', 'min'],
  },
  {
    value: 'dim',   groupLabel: 'Triads', label: 'Diminished',       suffix: '°',
    steps: [0, 3, 6],
    aliases: ['diminished', 'dim', 'o'],
  },
  {
    value: 'aug',   groupLabel: 'Triads', label: 'Augmented',        suffix: '+',
    steps: [0, 4, 8],
    aliases: ['augmented', 'aug', 'plus'],
  },
  {
    value: 'sus2',  groupLabel: 'Triads', label: 'Suspended 2nd',    suffix: 'sus2',
    steps: [0, 2, 7],
    aliases: ['suspended 2', 'sus2'],
  },
  {
    value: 'sus4',  groupLabel: 'Triads', label: 'Suspended 4th',    suffix: 'sus4',
    steps: [0, 5, 7],
    aliases: ['suspended 4', 'sus4'],
  },

  // ── 7th Chords ────────────────────────────────────────────────────────────
  {
    value: 'maj7',  groupLabel: '7th Chords', label: 'Major 7th',     suffix: 'Δ7',
    steps: [0, 4, 7, 11],
    aliases: ['major 7', 'major seventh', 'delta 7', 'maj7', 'M7'],
  },
  {
    value: 'dom7',  groupLabel: '7th Chords', label: 'Dominant 7th',  suffix: '7',
    steps: [0, 4, 7, 10],
    aliases: ['dominant 7', 'dominant seventh', 'dom7', '7'],
  },
  {
    value: 'min7',  groupLabel: '7th Chords', label: 'Minor 7th',     suffix: 'm7',
    steps: [0, 3, 7, 10],
    aliases: ['minor 7', 'minor seventh', 'min7', 'm7'],
  },
  {
    value: 'hdim7', groupLabel: '7th Chords', label: 'Half-Diminished', suffix: 'ø7',
    steps: [0, 3, 6, 10],
    aliases: ['half diminished', 'half-diminished', 'o7', 'm7b5', 'hdim'],
  },
  {
    value: 'dim7',  groupLabel: '7th Chords', label: 'Diminished 7th', suffix: '°7',
    steps: [0, 3, 6, 9],
    aliases: ['diminished 7', 'diminished seventh', 'dim7', 'o7'],
  },
  {
    value: 'mmaj7', groupLabel: '7th Chords', label: 'Minor-Major 7th', suffix: 'mΔ7',
    steps: [0, 3, 7, 11],
    aliases: ['minor major 7', 'minor-major 7', 'mmaj7', 'mM7'],
  },

  // ── 6th Chords ────────────────────────────────────────────────────────────
  {
    value: 'maj6',  groupLabel: '6th Chords', label: 'Major 6th',     suffix: '6',
    steps: [0, 4, 7, 9],
    aliases: ['major 6', 'major sixth', 'maj6', 'M6'],
  },
  {
    value: 'min6',  groupLabel: '6th Chords', label: 'Minor 6th',     suffix: 'm6',
    steps: [0, 3, 7, 9],
    aliases: ['minor 6', 'minor sixth', 'min6', 'm6'],
  },

  // ── Add / Sus ─────────────────────────────────────────────────────────────
  {
    value: 'add9',  groupLabel: 'Add / Sus', label: 'Add 9',           suffix: 'add9',
    steps: [0, 2, 4, 7],
    aliases: ['add 9', 'added 9', 'add9'],
  },
  {
    value: 'add4',  groupLabel: 'Add / Sus', label: 'Add 4',           suffix: 'add4',
    steps: [0, 4, 5, 7],
    aliases: ['add 4', 'added 4', 'add4'],
  },
];

// ── Build flat list ──────────────────────────────────────────────────────────

export const FLAT_CHORD_OPTIONS: FlatChordOption[] = RAW.map(({ aliases, ...rest }) => ({
  ...rest,
  searchText: [rest.label, rest.suffix, ...aliases].join(' ').toLowerCase(),
}));

export const chordOptionByValue: ReadonlyMap<string, FlatChordOption> =
  new Map(FLAT_CHORD_OPTIONS.map(o => [o.value, o]));

// ── Catalog lookup ───────────────────────────────────────────────────────────

/**
 * Returns the catalog `value` key whose interval set exactly matches `steps`.
 * Returns `null` for custom (non-catalog) interval combinations.
 */
export function resolveChordKey(steps: ReadonlySet<number>): string | null {
  const sorted = [...steps].sort((a, b) => a - b);
  for (const opt of FLAT_CHORD_OPTIONS) {
    if (opt.steps.length === sorted.length && opt.steps.every((s, i) => s === sorted[i])) {
      return opt.value;
    }
  }
  return null;
}
