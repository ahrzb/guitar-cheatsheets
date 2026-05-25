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
 * using exclusively other active scale degrees. The third check prefers a major
 * third (P4 − 1 = 4 st) over a minor third (3 st) on the rare occasion both
 * are present above the same root.
 */
export function computeChordQualities(
  activeSteps: Set<number>,
): Map<number, ChordQualityInfo> {
  const result = new Map<number, ChordQualityInfo>();

  for (const rootSt of activeSteps) {
    const rootDeg   = degreeLabelForSemitone(rootSt);
    const romanBase = DEGREE_TO_ROMAN_BASE[rootDeg];
    if (!romanBase) continue;

    // ── Third (prefer M3 over m3) ──────────────────────────────────────────
    const hasM3 = activeSteps.has((rootSt + 4) % 12);
    const hasm3 = activeSteps.has((rootSt + 3) % 12);
    if (!hasM3 && !hasm3) continue;
    const thirdOffset = hasM3 ? 4 : 3;
    const thirdSt     = (rootSt + thirdOffset) % 12;

    // ── Fifth (P5 first, then d5, then A5) ────────────────────────────────
    const fifthOffset = ([7, 6, 8] as const).find(
      (o) => activeSteps.has((rootSt + o) % 12),
    );
    if (fifthOffset === undefined) continue;
    const fifthSt = (rootSt + fifthOffset) % 12;

    // ── Quality ────────────────────────────────────────────────────────────
    let quality: TriadQuality;
    if      (thirdOffset === 4 && fifthOffset === 7) quality = 'major';
    else if (thirdOffset === 3 && fifthOffset === 7) quality = 'minor';
    else if (thirdOffset === 3 && fifthOffset === 6) quality = 'diminished';
    else if (thirdOffset === 4 && fifthOffset === 8) quality = 'augmented';
    else continue; // non-standard combination (e.g. M3 + d5)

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
