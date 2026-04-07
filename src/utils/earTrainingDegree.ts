import { DEGREE_HEX, SEMITONE_TO_DEGREE_LABEL } from './musicDegrees';

export function intervalToDegreeMap(scaleSteps: readonly number[]): Record<number, string> {
  const m: Record<number, string> = {};
  for (const st of scaleSteps) {
    m[st] = SEMITONE_TO_DEGREE_LABEL[st] ?? '?';
  }
  return m;
}

export function degreeSymbolForMidi(
  tonicPitchClass: number,
  midi: number,
  intervalToDegree: Readonly<Record<number, string>>,
): string | null {
  const rel = (((midi % 12) + 12) % 12 - tonicPitchClass + 12) % 12;
  return intervalToDegree[rel] ?? null;
}

export function degreeHexForMidi(
  tonicPitchClass: number,
  midi: number,
  intervalToDegree: Readonly<Record<number, string>>,
): string | null {
  const sym = degreeSymbolForMidi(tonicPitchClass, midi, intervalToDegree);
  if (sym == null) return null;
  return DEGREE_HEX[sym] ?? null;
}
