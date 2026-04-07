import type { ChordDiagramChord } from '../types/chordDiagram';
import { DEGREE_SEMITONES } from './musicDegrees';

/** Map chord diagram degree symbol → semitone above chord root. */
export function semitonesForChordDegreeLabel(lbl: string | null | undefined): number | undefined {
  if (lbl == null) return undefined;
  const st = DEGREE_SEMITONES[lbl];
  return st;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;
const ROMAN_EXTENDED = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII',
] as const;

function scaleDegreeRomanNumeral(degIdx: number, scaleLen: number): string {
  const i = ((degIdx % scaleLen) + scaleLen) % scaleLen;
  if (scaleLen === 7) {
    const r = ROMAN[((degIdx % 7) + 7) % 7];
    return r ?? '?';
  }
  return ROMAN_EXTENDED[i] ?? `°${i + 1}`;
}

function makeRoman(degIdx: number, quality: string, scaleLen: number): string {
  const r = scaleDegreeRomanNumeral(degIdx, scaleLen);
  if (r === '?') return '?';
  switch (quality) {
    case 'Major':
      return r;
    case 'Minor':
      return r.toLowerCase();
    case 'Diminished':
      return r.toLowerCase() + '°';
    case 'Augmented':
      return r + '+';
    case 'Sus2':
      return r + 'sus2';
    case 'Sus4':
      return r + 'sus4';
    case 'Dominant 7':
      return r + '7';
    case 'Major 7':
      return r + 'maj7';
    case 'Minor 7':
      return r.toLowerCase() + '7';
    case 'Minor-major 7':
      return r.toLowerCase() + 'maj7';
    default:
      return r;
  }
}

/** Triad on this scale step → harmonic-analysis Roman (i, ii°, III, …). */
export function diatonicTriadRoman(modeIntervals: number[], rootIdx: number): string {
  const n = modeIntervals.length;
  if (n < 3) return '';
  const r = ((rootIdx % n) + n) % n;
  const p0 = modeIntervals[r];
  const p1 = modeIntervals[(r + 2) % n];
  const p2 = modeIntervals[(r + 4) % n];
  if (p0 === undefined || p1 === undefined || p2 === undefined) return '';
  const third = (p1 - p0 + 12) % 12;
  const fifth = (p2 - p0 + 12) % 12;
  const num = scaleDegreeRomanNumeral(r, n);
  if (num === '?') return '';
  if (third === 3 && fifth === 7) return num.toLowerCase();
  if (third === 4 && fifth === 7) return num;
  if (third === 3 && fifth === 6) return `${num.toLowerCase()}°`;
  if (third === 4 && fifth === 8) return `${num}+`;
  return num.toLowerCase();
}

type TriadShapeLabels = Pick<ChordDiagramChord, 'labels'>;

/** degreeIdx = scale degree on A string; rootIdx = chord root's scale degree. */
export function getDiatonicMatches(
  shape: TriadShapeLabels,
  qualityName: string,
  modeIntervals: number[],
): { degreeIdx: number; rootIdx: number; roman: string }[] {
  const labels = shape.labels ?? [];
  const aInt = semitonesForChordDegreeLabel(labels[1]);
  if (aInt === undefined) return [];
  const noteInts = [1, 2, 3].map((i) => semitonesForChordDegreeLabel(labels[i]));
  if (noteInts.some((n) => n === undefined)) return [];
  const notes = noteInts as number[];

  const n = modeIntervals.length;
  const matches: { degreeIdx: number; rootIdx: number; roman: string }[] = [];
  for (let di = 0; di < n; di++) {
    const aPitch = modeIntervals[di];
    if (aPitch === undefined) continue;
    const rootPitch = (aPitch - aInt + 12) % 12;

    const rootIdx = modeIntervals.indexOf(rootPitch);
    if (rootIdx === -1) continue;

    if (!notes.every((ci) => modeIntervals.includes((rootPitch + ci) % 12))) continue;

    const roman = makeRoman(rootIdx, qualityName, n);
    matches.push({
      degreeIdx: di,
      rootIdx,
      roman,
    });
  }
  return matches;
}
