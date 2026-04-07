import type { HoverMode } from '../types/chordDiagram';
import { SEMITONE_TO_DEGREE_LABEL } from './musicDegrees';

/** One chromatic step from tonic; labels align with Scales picker, fretboard colors, and triad hover. */
export type ChromaticDegreeSlot = { st: number; label: string; hint: string };

export const CHROMATIC_DEGREE_SLOTS: readonly ChromaticDegreeSlot[] = [
  { st: 0, label: '1', hint: 'root' },
  { st: 1, label: 'b2', hint: '' },
  { st: 2, label: '2', hint: '' },
  { st: 3, label: 'b3', hint: '' },
  { st: 4, label: '3', hint: '' },
  { st: 5, label: '4', hint: '' },
  { st: 6, label: 'b5', hint: '♯4' },
  { st: 7, label: '5', hint: '' },
  { st: 8, label: 'b6', hint: '' },
  { st: 9, label: '6', hint: '' },
  { st: 10, label: 'b7', hint: '' },
  { st: 11, label: '7', hint: '' },
];

export function degreeLabelForSemitone(st: number): string {
  const k = ((st % 12) + 12) % 12;
  return SEMITONE_TO_DEGREE_LABEL[k] ?? '?';
}

/** Sorted pitch classes and chromatic degree symbols from any step list (e.g. catalog `steps`). */
export function intervalsAndDegreesFromSteps(steps: readonly number[]): {
  intervals: number[];
  degrees: string[];
} {
  const intervals = [...steps].sort((a, b) => a - b);
  const degrees = intervals.map((st) => degreeLabelForSemitone(st));
  return { intervals, degrees };
}

/** Catalog / `HierarchyScale.steps` → parallel degree symbols (sorted by pitch class). */
export function hoverModeFromCatalogSteps(steps: readonly number[]): HoverMode {
  const { intervals, degrees } = intervalsAndDegreesFromSteps(steps);
  return { intervals, degrees };
}

/** Pitch class offset from tonic → default degree symbol (not mode-specific spelling). */
export function chromaticDegreeLabelFromTonicPc(pc: number): string {
  return degreeLabelForSemitone(((pc % 12) + 12) % 12);
}
