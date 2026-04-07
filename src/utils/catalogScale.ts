import type { FlatScaleOption } from '../data/scaleHierarchy';
import {
  encodePickerKey,
  findScale,
  parsePickerKey,
  type HierarchyScale,
} from '../data/scaleHierarchy';
import type { HoverMode } from '../types/chordDiagram';
import type { Scale, ScaleCatalogRef } from '../types/scale';
import { intervalsAndDegreesFromSteps } from './chromaticDegreeLabels';

export type { Scale, ScaleCatalogRef } from '../types/scale';

function freezeNums(xs: number[]): readonly number[] {
  return Object.freeze(xs.slice()) as readonly number[];
}

export function buildScaleFromHierarchy(
  sc: HierarchyScale,
  ref: ScaleCatalogRef,
  groupLabel?: string,
): Scale {
  const pickerKey = encodePickerKey(ref.familyId, ref.branchId, ref.scaleId);
  const { intervals, degrees } = intervalsAndDegreesFromSteps(sc.steps);
  const pitchClasses = Object.freeze(intervals.slice()) as readonly number[];
  const ctx = sc.defaultContext ?? [];
  return {
    ...ref,
    pickerKey,
    label: sc.label,
    groupLabel,
    steps: pitchClasses,
    intervals: pitchClasses,
    degrees: Object.freeze(degrees.slice()) as readonly string[],
    degreeCount: intervals.length,
    defaultContext: freezeNums([...ctx]),
  };
}

export function buildScaleFromPickerKey(pickerKey: string, groupLabel?: string): Scale {
  const ref = parsePickerKey(pickerKey);
  const sc = findScale(ref.familyId, ref.branchId, ref.scaleId);
  return buildScaleFromHierarchy(sc, ref, groupLabel);
}

export function buildScaleFromFlatOption(opt: FlatScaleOption): Scale {
  return buildScaleFromPickerKey(opt.value, opt.groupLabel);
}

/** Chord diagram / triad UI: mutable arrays for existing `HoverMode` props. */
export function scaleToHoverMode(s: Scale): HoverMode {
  return { intervals: [...s.intervals], degrees: [...s.degrees] };
}

/** Active scale degrees and optional framing/context tones (Scales page). */
export function degreeSetsFromScale(s: Scale): { active: Set<number>; context: Set<number> } {
  const active = new Set(s.steps);
  const context = new Set<number>();
  for (const st of s.defaultContext) {
    if (st !== 0 && !active.has(st)) context.add(st);
  }
  return { active, context };
}

export function scalePitchClassSet(s: Scale): Set<number> {
  return new Set(s.steps);
}
