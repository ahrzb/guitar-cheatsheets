import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FretboardLabelModeToggle from '../components/FretboardLabelModeToggle';
import ScaleAndDegreePicker from '../components/ScaleAndDegreePicker';
import ScaleSearchCombobox, { type ScaleSearchComboboxHandle } from '../components/ScaleSearchCombobox';
import SevenStringScaleFretboard from '../components/SevenStringScaleFretboard';
import TwoStringPatternGrid from '../components/TwoStringPatternGrid';
import {
  DEFAULT_PICKER,
  FLAT_SCALE_OPTIONS,
  catalogKeyForActiveSteps,
  findScale,
} from '../data/scaleHierarchy';
import {
  buildScaleFromHierarchy,
  buildScaleFromPickerKey,
  degreeSetsFromScale,
} from '../utils/catalogScale';
import {
  DIATONIC_TWO_STRING_BASE_PATTERNS,
  PENTATONIC_TWO_STRING_BASE_PATTERNS,
  matchDiatonicModeIndex,
  matchPentatonicModeIndex,
  relabelDiatonicPatterns,
  relabelPentatonicPatterns,
  sortTwoStringPatternsByBottomLeftInView,
} from '../utils/scalePatternRelabel';
import { rotateIntervalSetWithActive, rotateScaleMode } from '../utils/rotateScaleMode';
import { degreeLabelForSemitone } from '../utils/chromaticDegreeLabels';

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
    intervalToDegree[st] = degreeLabelForSemitone(st);
  }

  return { ok: true, intervals, intervalToDegree };
}

export default function Scales() {
  const [degreeSets, setDegreeSets] = useState(() =>
    degreeSetsFromScale(
      buildScaleFromHierarchy(
        findScale(DEFAULT_PICKER.familyId, DEFAULT_PICKER.branchId, DEFAULT_PICKER.scaleId),
        DEFAULT_PICKER,
      ),
    ),
  );
  const activeSteps = degreeSets.active;
  const contextSteps = degreeSets.context;
  const [labelKind, setLabelKind] = useState<'degrees' | 'notes'>('degrees');
  const [tonicPitchClass, setTonicPitchClass] = useState(9);
  const scaleSearchRef = useRef<ScaleSearchComboboxHandle>(null);

  const parsed = useMemo(() => buildOverview(activeSteps), [activeSteps]);

  const contextOnlyIntervals = useMemo(
    () => [...contextSteps].filter((st) => !activeSteps.has(st)).sort((a, b) => a - b),
    [contextSteps, activeSteps],
  );

  const contextIntervalToDegree = useMemo(() => {
    const m: Record<number, string> = {};
    for (const st of contextOnlyIntervals) {
      m[st] = degreeLabelForSemitone(st);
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
      const minFret = -1;
      const maxFret = 4;
      return {
        patterns: sortTwoStringPatternsByBottomLeftInView(
          relabelDiatonicPatterns(DIATONIC_TWO_STRING_BASE_PATTERNS, dIdx),
          minFret,
          maxFret,
        ),
        stringInterval: 5,
        minFret,
        maxFret,
        warpMinFret: -1,
        warpMaxFret: 5,
      };
    }
    const pIdx = matchPentatonicModeIndex(activeSteps);
    if (pIdx != null) {
      const minFret = -1;
      const maxFret = 3;
      return {
        patterns: sortTwoStringPatternsByBottomLeftInView(
          relabelPentatonicPatterns(PENTATONIC_TWO_STRING_BASE_PATTERNS, pIdx),
          minFret,
          maxFret,
        ),
        stringInterval: 5,
        minFret,
        maxFret,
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

  const onScalePick = useCallback((value: string, tonicPitchClass?: number) => {
    if (value === '__custom__') return;
    setDegreeSets(degreeSetsFromScale(buildScaleFromPickerKey(value)));
    if (tonicPitchClass !== undefined) {
      setTonicPitchClass(((tonicPitchClass % 12) + 12) % 12);
    }
  }, []);

  const onRotateMode = useCallback((dir: 1 | -1) => {
    setDegreeSets((d) => {
      const r = rotateScaleMode(d.active, dir);
      if (!r) return d;
      return {
        active: r.steps,
        context: rotateIntervalSetWithActive(d.active, d.context, dir),
      };
    });
  }, []);

  /** Modal rotation + tonic shift so the same pitch classes stay highlighted; root spelling changes. */
  const onRotateModeKeepPitches = useCallback((dir: 1 | -1) => {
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
  }, []);

  const onTransposeKey = useCallback((dir: 1 | -1) => {
    setTonicPitchClass((t) => (t + dir + 1200) % 12);
  }, []);

  const onPickKeyFromInterval = (st: number) => {
    setTonicPitchClass((t) => (t + st) % 12);
  };

  const actionsRef = useRef({
    onTransposeKey,
    onRotateMode,
    onRotateModeKeepPitches,
    onScalePick,
    resolvedCatalogKey,
  });
  useEffect(() => {
    actionsRef.current = {
      onTransposeKey,
      onRotateMode,
      onRotateModeKeepPitches,
      onScalePick,
      resolvedCatalogKey,
    };
  }, [onTransposeKey, onRotateMode, onRotateModeKeepPitches, onScalePick, resolvedCatalogKey]);

  useEffect(() => {
    const isTextField = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.isContentEditable) return true;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isTextField(e.target)) return;

      const mod = e.ctrlKey || e.metaKey;
      const arrowUp = e.key === 'ArrowUp' || e.code === 'ArrowUp';
      const arrowDown = e.key === 'ArrowDown' || e.code === 'ArrowDown';
      const arrowLeft = e.key === 'ArrowLeft' || e.code === 'ArrowLeft';
      const arrowRight = e.key === 'ArrowRight' || e.code === 'ArrowRight';

      if (mod && (e.code === 'KeyK' || e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        scaleSearchRef.current?.focusPicker();
        return;
      }

      if (mod && (arrowLeft || arrowRight)) {
        e.preventDefault();
        actionsRef.current.onRotateModeKeepPitches(arrowRight ? 1 : -1);
        return;
      }

      if (mod || e.altKey) return;

      if (arrowLeft) {
        e.preventDefault();
        actionsRef.current.onTransposeKey(-1);
        return;
      }
      if (arrowRight) {
        e.preventDefault();
        actionsRef.current.onTransposeKey(1);
        return;
      }
      if (arrowUp) {
        e.preventDefault();
        actionsRef.current.onRotateMode(-1);
        return;
      }
      if (arrowDown) {
        e.preventDefault();
        actionsRef.current.onRotateMode(1);
        return;
      }
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setLabelKind((k) => (k === 'degrees' ? 'notes' : 'degrees'));
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  return (
    <div className="w-full min-w-0 max-w-full space-y-8">
      <div className="flex w-full min-w-0 flex-col gap-2">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-[12rem]">
            <ScaleSearchCombobox
              ref={scaleSearchRef}
              flatOptions={FLAT_SCALE_OPTIONS}
              value={resolvedCatalogKey ?? '__custom__'}
              isCustom={resolvedCatalogKey === null}
              onPick={onScalePick}
              containerClassName="relative w-full min-w-0 max-w-full"
              showSelectionCaption={false}
            />
          </div>
          <FretboardLabelModeToggle variant="minimal" value={labelKind} onChange={setLabelKind} />
        </div>
        <ScaleAndDegreePicker
          activeSteps={activeSteps}
          contextSteps={contextSteps}
          onCycleStep={cycleStep}
          onRotateMode={onRotateMode}
          onRotateModeKeepPitches={onRotateModeKeepPitches}
          onTransposeKey={onTransposeKey}
          onPickKeyFromInterval={onPickKeyFromInterval}
          parseError={!parsed.ok ? parsed.error : null}
          tonicPitchClass={tonicPitchClass}
        />
      </div>

      {parsed.ok && (
        <section
          className="min-w-0 max-w-full"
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
          className="min-w-0 max-w-full"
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
