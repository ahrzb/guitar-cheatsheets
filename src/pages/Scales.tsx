import { useMemo, useState } from 'react';
import FretboardLabelModeToggle from '../components/FretboardLabelModeToggle';
import ScaleAndDegreePicker from '../components/ScaleAndDegreePicker';
import ScaleSearchCombobox from '../components/ScaleSearchCombobox';
import TonicSearchCombobox from '../components/TonicSearchCombobox';
import SevenStringScaleFretboard from '../components/SevenStringScaleFretboard';
import TwoStringPatternGrid from '../components/TwoStringPatternGrid';
import {
  DEFAULT_PICKER,
  catalogKeyForActiveSteps,
  degreeSetsFromCatalogScale,
  findScale,
  getFlatScaleOptions,
  parsePickerKey,
} from '../data/scaleHierarchy';
import {
  DIATONIC_TWO_STRING_BASE_PATTERNS,
  PENTATONIC_TWO_STRING_BASE_PATTERNS,
  matchDiatonicModeIndex,
  matchPentatonicModeIndex,
  relabelDiatonicPatterns,
  relabelPentatonicPatterns,
} from '../utils/scalePatternRelabel';
import { rotateIntervalSetWithActive, rotateScaleMode } from '../utils/rotateScaleMode';

/** One toggle per pitch class from the tonic; labels match `musicDegrees` / fretboard colors. */
const CHROMATIC_SLOTS = [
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

const FLAT_SCALE_OPTIONS = getFlatScaleOptions();

function buildOverview(
  activeSet: Set<number>,
):
  | { ok: false; error: string }
  | { ok: true; intervals: number[]; intervalToDegree: Record<number, string> } {
  const intervals = [...activeSet].sort((a, b) => a - b);
  if (intervals.length < 2) {
    return {
      ok: false,
      error: 'Choose at least one more degree besides the root (1).',
    };
  }
  if (!activeSet.has(0)) {
    return { ok: false, error: 'The root (1) must stay on.' };
  }

  const intervalToDegree: Record<number, string> = {};
  for (const st of intervals) {
    const slot = CHROMATIC_SLOTS.find((s) => s.st === st);
    intervalToDegree[st] = slot?.label ?? '?';
  }

  return { ok: true, intervals, intervalToDegree };
}

export default function Scales() {
  const [degreeSets, setDegreeSets] = useState(() =>
    degreeSetsFromCatalogScale(findScale(DEFAULT_PICKER.familyId, DEFAULT_PICKER.branchId, DEFAULT_PICKER.scaleId)),
  );
  const activeSteps = degreeSets.active;
  const contextSteps = degreeSets.context;
  const [labelKind, setLabelKind] = useState<'degrees' | 'notes'>('degrees');
  const [tonicPitchClass, setTonicPitchClass] = useState(9);

  const parsed = useMemo(() => buildOverview(activeSteps), [activeSteps]);

  const contextOnlyIntervals = useMemo(
    () => [...contextSteps].filter((st) => !activeSteps.has(st)).sort((a, b) => a - b),
    [contextSteps, activeSteps],
  );

  const contextIntervalToDegree = useMemo(() => {
    const m: Record<number, string> = {};
    for (const st of contextOnlyIntervals) {
      const slot = CHROMATIC_SLOTS.find((s) => s.st === st);
      m[st] = slot?.label ?? '?';
    }
    return m;
  }, [contextOnlyIntervals]);

  const resolvedCatalogKey = useMemo(
    () => catalogKeyForActiveSteps(FLAT_SCALE_OPTIONS, activeSteps),
    [activeSteps],
  );

  const twoStringSection = useMemo(() => {
    const dIdx = matchDiatonicModeIndex(activeSteps);
    if (dIdx != null) {
      return {
        patterns: relabelDiatonicPatterns(DIATONIC_TWO_STRING_BASE_PATTERNS, dIdx),
        stringInterval: 5,
        minFret: -1,
        maxFret: 4,
        warpMinFret: -1,
        warpMaxFret: 5,
      };
    }
    const pIdx = matchPentatonicModeIndex(activeSteps);
    if (pIdx != null) {
      return {
        patterns: relabelPentatonicPatterns(PENTATONIC_TWO_STRING_BASE_PATTERNS, pIdx),
        stringInterval: 5,
        minFret: -1,
        maxFret: 3,
        warpMinFret: -1,
        warpMaxFret: 4,
      };
    }
    return null;
  }, [activeSteps]);

  const cycleStep = (st: number) => {
    if (st === 0) return;
    setDegreeSets((prev) => {
      const a = new Set(prev.active);
      const c = new Set(prev.context);
      if (c.has(st)) {
        c.delete(st);
      } else if (a.has(st)) {
        a.delete(st);
        c.add(st);
      } else {
        a.add(st);
        c.delete(st);
      }
      a.add(0);
      c.delete(0);
      return { active: a, context: c };
    });
  };

  const onScalePick = (value: string) => {
    if (value === '__custom__') return;
    const { familyId, branchId, scaleId } = parsePickerKey(value);
    const sc = findScale(familyId, branchId, scaleId);
    setDegreeSets(degreeSetsFromCatalogScale(sc));
  };

  const onRotateMode = (dir: 1 | -1) => {
    let tonicDelta: number | null = null;
    setDegreeSets((d) => {
      const r = rotateScaleMode(d.active, dir);
      if (!r) return d;
      tonicDelta = r.tonicDelta;
      return {
        active: r.steps,
        context: rotateIntervalSetWithActive(d.active, d.context, dir),
      };
    });
    if (tonicDelta !== null) {
      const d = tonicDelta;
      setTonicPitchClass((t) => (t + d + 144) % 12);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="mb-6 mt-1 flex w-full min-w-0 flex-col gap-2 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <ScaleSearchCombobox
          flatOptions={FLAT_SCALE_OPTIONS}
          value={resolvedCatalogKey ?? '__custom__'}
          isCustom={resolvedCatalogKey === null}
          onPick={onScalePick}
          containerClassName="relative w-full min-w-0 max-w-full"
          showSelectionCaption={false}
        />
        <ScaleAndDegreePicker
          chromaticSlots={CHROMATIC_SLOTS}
          activeSteps={activeSteps}
          contextSteps={contextSteps}
          onCycleStep={cycleStep}
          onRotateMode={onRotateMode}
          parseError={!parsed.ok ? parsed.error : null}
          tonicPitchClass={tonicPitchClass}
        />
      </div>

      <div className="mb-6 flex min-w-0 w-full flex-wrap items-end gap-3 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="shrink-0">
          <TonicSearchCombobox value={tonicPitchClass} onPick={setTonicPitchClass} />
        </div>
        <div className="ml-auto shrink-0">
          <FretboardLabelModeToggle variant="minimal" value={labelKind} onChange={setLabelKind} />
        </div>
      </div>

      {parsed.ok && (
        <section
          className="mb-8 min-w-0 max-w-full -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          aria-label="Scale degrees on 7-string fretboard"
        >
          <SevenStringScaleFretboard
            tonicPitchClass={tonicPitchClass}
            intervals={parsed.intervals}
            intervalToDegree={parsed.intervalToDegree}
            contextIntervals={contextOnlyIntervals}
            contextIntervalToDegree={contextIntervalToDegree}
            showNoteNames={labelKind === 'notes'}
          />
        </section>
      )}

      {parsed.ok && twoStringSection && (
        <section
          className="mb-8 min-w-0 max-w-full -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          aria-label="Two-string patterns"
        >
          <TwoStringPatternGrid
            showTitles={false}
            patterns={twoStringSection.patterns}
            stringInterval={twoStringSection.stringInterval}
            minFret={twoStringSection.minFret}
            maxFret={twoStringSection.maxFret}
            warpMinFret={twoStringSection.warpMinFret}
            warpMaxFret={twoStringSection.warpMaxFret}
            displayRootPitchClass={labelKind === 'notes' ? tonicPitchClass : undefined}
          />
        </section>
      )}
    </div>
  );
}
