import { PITCH_CLASS_NAMES } from './noteLabel';

export type ParsedScaleSearchCommand = {
  /** When the query starts with a note name, the pitch class to apply on pick (0–11). */
  tonicPitchClass: number | null;
  /** Canonical label from `PITCH_CLASS_NAMES`, e.g. "F#". */
  tonicLabel: string | null;
  /** String passed to scale name filtering (word match). */
  scaleSearchQuery: string;
};

const LETTER_PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const LEADING_NOTE_RE = /^([A-Ga-g])([#♯b♭]?)(.*)$/;

function parseLeadingNote(queryTrimmed: string): {
  pc: number;
  label: string;
  acc: string;
  restRaw: string;
} | null {
  const m = queryTrimmed.match(LEADING_NOTE_RE);
  if (!m) return null;
  const letter = m[1]!.toUpperCase();
  const acc = m[2] ?? '';
  const restRaw = m[3] ?? '';
  const base = LETTER_PC[letter];
  if (base === undefined) return null;

  let delta = 0;
  if (acc === '#' || acc === '♯') delta = 1;
  else if (acc === 'b' || acc === '♭') delta = -1;

  const pc = (base + delta + 120) % 12;
  const label = PITCH_CLASS_NAMES[pc]!;
  return { pc, label, acc, restRaw };
}

function scaleQueryFromRest(restTrimmed: string): string {
  if (!restTrimmed) {
    return 'ionian major';
  }
  if (/^(m|min|minor)$/i.test(restTrimmed)) {
    return 'aeolian natural minor';
  }
  if (/^(maj|major)$/i.test(restTrimmed)) {
    return 'ionian major';
  }
  return restTrimmed;
}

/** Avoid “dorian” → D + orian; allow Am, F#m, “C dorian”, lone “G”, etc. */
function shouldTreatAsNotePlusScale(acc: string, restRaw: string, restTrimmed: string): boolean {
  if (acc !== '') return true;
  if (restTrimmed === '') return true;
  if (/^\s/.test(restRaw)) return true;
  if (/^(m|min|minor|maj|major)$/i.test(restTrimmed)) return true;
  return false;
}

/**
 * If the trimmed query begins with a pitch name (A–G plus optional #/b), the following text is used
 * as the scale search string; lone pitch → major (Ionian); trailing `m` / `min` / `minor` → natural minor.
 */
export function parseScaleSearchCommand(queryRaw: string): ParsedScaleSearchCommand {
  const trimmed = queryRaw.trim();
  if (!trimmed) {
    return { tonicPitchClass: null, tonicLabel: null, scaleSearchQuery: '' };
  }

  const head = parseLeadingNote(trimmed);
  if (!head) {
    return { tonicPitchClass: null, tonicLabel: null, scaleSearchQuery: trimmed };
  }

  const restTrimmed = head.restRaw.trim();
  if (!shouldTreatAsNotePlusScale(head.acc, head.restRaw, restTrimmed)) {
    return { tonicPitchClass: null, tonicLabel: null, scaleSearchQuery: trimmed };
  }

  return {
    tonicPitchClass: head.pc,
    tonicLabel: head.label,
    scaleSearchQuery: scaleQueryFromRest(restTrimmed),
  };
}
