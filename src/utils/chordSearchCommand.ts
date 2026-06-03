import { PITCH_CLASS_NAMES } from './noteLabel';

export type ParsedChordCommand = {
  /** Pitch class of the root note (0-11), or null if no root was detected in the query. */
  rootPc:       number | null;
  /** Canonical root label, e.g. "F#", or null. */
  rootLabel:    string | null;
  /**
   * Normalized quality search string to pass to `filterChordOptions`.
   * E.g. typing "Am7" produces qualityQuery = "minor 7".
   */
  qualityQuery: string;
};

// ── Note name parsing (shared logic with parseScaleSearchCommand) ─────────────

const LETTER_PC: Record<string, number> = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11,
};

const LEADING_NOTE_RE = /^([A-Ga-g])([#♯b♭]?)(.*)$/;

function parseLeadingNote(trimmed: string) {
  const m = trimmed.match(LEADING_NOTE_RE);
  if (!m) return null;
  const letter = m[1]!.toUpperCase();
  const acc    = m[2] ?? '';
  const restRaw = m[3] ?? '';
  const base   = LETTER_PC[letter];
  if (base === undefined) return null;
  let delta = 0;
  if (acc === '#' || acc === '♯') delta =  1;
  else if (acc === 'b' || acc === '♭') delta = -1;
  const pc = (base + delta + 120) % 12;
  return { pc, label: PITCH_CLASS_NAMES[pc]!, acc, restRaw };
}

// ── Quality suffix → searchText fragment ─────────────────────────────────────

const SUFFIX_MAP: Array<[RegExp, string]> = [
  [/^$/,                                    'major'],
  [/^(maj|major)$/i,                        'major'],
  [/^(m|min|minor)$/i,                      'minor'],
  [/^(maj7|major7|M7)$/i,                   'major 7'],
  [/^(m7|min7|minor7)$/i,                   'minor 7'],
  [/^(dom7|7)$/,                            'dominant 7'],
  [/^(hdim7|o7|m7b5)$/i,                    'half diminished'],
  [/^(dim7)$/i,                             'diminished 7'],
  [/^(mmaj7|mM7)$/i,                        'minor major 7'],
  [/^(dim|o)$/i,                            'diminished'],
  [/^(aug|\+)$/i,                           'augmented'],
  [/^sus2$/i,                               'sus2'],
  [/^sus4$/i,                               'sus4'],
  [/^(maj6|6|M6)$/i,                        'major 6'],
  [/^(min6|m6)$/i,                          'minor 6'],
  [/^add9$/i,                               'add 9'],
  [/^add4$/i,                               'add 4'],
];

function qualityQueryFromRest(rest: string): string {
  const t = rest.trim();
  for (const [re, replacement] of SUFFIX_MAP) {
    if (re.test(t)) return replacement;
  }
  return t || 'major';
}

// ── Ambiguity guard ───────────────────────────────────────────────────────────

/** Decide whether the parsed letter+rest should be read as root+quality vs a plain text search. */
function shouldTreatAsNotePlusChord(acc: string, restRaw: string, restTrimmed: string): boolean {
  if (acc !== '') return true;          // F#, Bb — unambiguous
  if (restTrimmed === '') return true;  // bare "G"
  if (/^\s/.test(restRaw)) return true; // space after letter: "G minor"
  // Suffix glued directly to letter: "Am", "Cmaj7", "G7", "Bdim", etc.
  if (/^(m7?|maj7?|dom7|7|dim7?|aug|sus[24]|hdim7|o7|mmaj7|mM7|\+|add[49]|min7?|M7|6|m6)$/i.test(restTrimmed)) return true;
  return false;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Parses a free-text chord search query into a root pitch class and quality filter string.
 *
 * Examples:
 *   "Am"    → { rootPc: 9, rootLabel: "A", qualityQuery: "minor" }
 *   "Cmaj7" → { rootPc: 0, rootLabel: "C", qualityQuery: "major 7" }
 *   "G7"    → { rootPc: 7, rootLabel: "G", qualityQuery: "dominant 7" }
 *   "minor" → { rootPc: null, rootLabel: null, qualityQuery: "minor" }
 *   "G"     → { rootPc: 7, rootLabel: "G", qualityQuery: "major" }
 */
export function parseChordSearchCommand(raw: string): ParsedChordCommand {
  const trimmed = raw.trim();
  if (!trimmed) return { rootPc: null, rootLabel: null, qualityQuery: '' };

  const head = parseLeadingNote(trimmed);
  if (!head) return { rootPc: null, rootLabel: null, qualityQuery: trimmed };

  const restTrimmed = head.restRaw.trim();
  if (!shouldTreatAsNotePlusChord(head.acc, head.restRaw, restTrimmed)) {
    return { rootPc: null, rootLabel: null, qualityQuery: trimmed };
  }

  return {
    rootPc:       head.pc,
    rootLabel:    head.label,
    qualityQuery: qualityQueryFromRest(restTrimmed),
  };
}
