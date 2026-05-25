/**
 * Chord quality computation from active scale steps.
 *
 * For each active scale degree, tries to build a triad by stacking thirds
 * using other active degrees. Returns major / minor / diminished / augmented
 * quality and the corresponding Roman numeral symbol.
 */

import { degreeLabelForSemitone } from './chromaticDegreeLabels';

export type TriadQuality = 'major' | 'minor' | 'diminished' | 'augmented';

export type ChordQualityInfo = {
  rootSt:       number;       // semitone of root from tonic (0–11)
  thirdSt:      number;       // semitone of third from tonic (0–11)
  fifthSt:      number;       // semitone of fifth from tonic (0–11)
  rootDeg:      string;       // degree label of root, e.g. '1', 'b3'
  thirdDeg:     string;       // degree label of third
  fifthDeg:     string;       // degree label of fifth
  quality:      TriadQuality;
  romanNumeral: string;       // e.g. 'I', 'ii', 'bVII', 'vii°', 'III+'
};

/** Uppercase Roman numeral base for each degree label. */
const DEGREE_TO_ROMAN_BASE: Record<string, string> = {
  '1': 'I',
  b2:  'bII',
  '2': 'II',
  b3:  'bIII',
  '3': 'III',
  '4': 'IV',
  b5:  'bV',
  '5': 'V',
  b6:  'bVI',
  '6': 'VI',
  b7:  'bVII',
  '7': 'VII',
};

/**
 * Compute triad chord quality for each active scale degree.
 *
 * Only includes degrees that form identifiable major / minor / dim / aug triads
 * using exclusively other active scale degrees. All four triad shapes are tried
 * in priority order (major → minor → dim → aug) so the first valid match wins —
 * this correctly handles exotic scales where a root has both a major and minor
 * third present (e.g. harmonic minor VII → diminished, not a dropped chord).
 */
export function computeChordQualities(
  activeSteps: Set<number>,
): Map<number, ChordQualityInfo> {
  const result = new Map<number, ChordQualityInfo>();

  for (const rootSt of activeSteps) {
    const rootDeg   = degreeLabelForSemitone(rootSt);
    const romanBase = DEGREE_TO_ROMAN_BASE[rootDeg];
    if (!romanBase) continue;

    // ── Try each standard triad shape in quality-priority order ───────────
    // Checking all four shapes (rather than pre-filtering the third) handles
    // the edge case where a root has BOTH a major and minor third in the scale
    // (e.g. harmonic minor VII: G# has both B=m3 and C=M3 above it, but only
    // the m3+d5 combination forms a valid triad — vii°).
    const TRIAD_SHAPES = [
      [4, 7, 'major'      as TriadQuality],
      [3, 7, 'minor'      as TriadQuality],
      [3, 6, 'diminished' as TriadQuality],
      [4, 8, 'augmented'  as TriadQuality],
    ] as const;

    let matchShape: { thirdOffset: number; fifthOffset: number; quality: TriadQuality } | null = null;
    for (const [tOff, fOff, q] of TRIAD_SHAPES) {
      if (
        activeSteps.has((rootSt + tOff) % 12) &&
        activeSteps.has((rootSt + fOff) % 12)
      ) {
        matchShape = { thirdOffset: tOff, fifthOffset: fOff, quality: q };
        break;
      }
    }
    if (!matchShape) continue;

    const { thirdOffset, fifthOffset, quality } = matchShape;
    const thirdSt = (rootSt + thirdOffset) % 12;
    const fifthSt = (rootSt + fifthOffset) % 12;

    // ── Roman numeral ──────────────────────────────────────────────────────
    const isUpper = quality === 'major' || quality === 'augmented';
    const base    = isUpper ? romanBase : romanBase.toLowerCase();
    const suffix  = quality === 'diminished' ? '°' : quality === 'augmented' ? '+' : '';

    result.set(rootSt, {
      rootSt,
      thirdSt,
      fifthSt,
      rootDeg,
      thirdDeg:     degreeLabelForSemitone(thirdSt),
      fifthDeg:     degreeLabelForSemitone(fifthSt),
      quality,
      romanNumeral: base + suffix,
    });
  }

  return result;
}
