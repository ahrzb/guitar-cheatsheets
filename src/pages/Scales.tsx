import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useGuitarAudio } from '../audio/useGuitarAudio';
import FretboardLabelModeToggle from '../components/FretboardLabelModeToggle';
import ScaleAndDegreePicker from '../components/ScaleAndDegreePicker';
import ScaleSearchCombobox, { type ScaleSearchComboboxHandle } from '../components/ScaleSearchCombobox';
import { Fretboard, Note as FretboardNote, String as FretboardString, type FretboardHandle } from '../components/Fretboard';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import TwoStringPatternFretboard from '../components/TwoStringPatternFretboard';
import TwoStringPatternSortToggle from '../components/TwoStringPatternSortToggle';
import {
  DEFAULT_PICKER,
  FLAT_SCALE_OPTIONS,
  catalogKeyForActiveSteps,
  findScale,
} from '../data/scaleHierarchy';
import {
  findPickerKeyByScaleId,
  noteToSlug,
  paramToSteps,
  pickerKeyToScaleId,
  resolveScaleId,
  scaleIdToSlug,
  slugToPc,
  stepsToParam,
} from '../utils/urlState';
import { useFavoriteScales } from '../hooks/useFavoriteScales';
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
  sortTwoStringPatternsByBottomLeftMidiInView,
  type TwoStringPatternSortMode,
} from '../utils/scalePatternRelabel';
import { rotateIntervalSetWithActive, rotateScaleMode } from '../utils/rotateScaleMode';
import { degreeLabelForSemitone } from '../utils/chromaticDegreeLabels';
import { computeChordQualities } from '../utils/chordQuality';
import { SEVEN_STRING_HCV_TUNES, SEVEN_STRING_HCV_MIDI_MAP } from '../utils/sevenStringScalePlaybackLayout';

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
  const { scaleId: scaleSlug, tonic: tonicSlug } = useParams<{ scaleId?: string; tonic?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [degreeSets, setDegreeSets] = useState(() => {
    if (scaleSlug === 'custom') {
      const stepsParam = searchParams.get('steps');
      const steps = stepsParam ? paramToSteps(stepsParam) : new Set([0, 2, 3, 5, 7, 8, 10]);
      steps.add(0);
      return { active: steps, context: new Set<number>() };
    }
    if (scaleSlug) {
      const canonicalId = resolveScaleId(scaleSlug);
      const pickerKey = findPickerKeyByScaleId(canonicalId);
      if (pickerKey) return degreeSetsFromScale(buildScaleFromPickerKey(pickerKey));
    }
    return degreeSetsFromScale(
      buildScaleFromHierarchy(
        findScale(DEFAULT_PICKER.familyId, DEFAULT_PICKER.branchId, DEFAULT_PICKER.scaleId),
        DEFAULT_PICKER,
      ),
    );
  });
  const activeSteps = degreeSets.active;
  const contextSteps = degreeSets.context;
  const [labelKind, setLabelKind] = useState<'degrees' | 'notes'>('degrees');
  const [twoStringSort, setTwoStringSort] = useState<TwoStringPatternSortMode>('degree');
  const [tonicPitchClass, setTonicPitchClass] = useState(() => slugToPc(tonicSlug ?? '') ?? 9);
  const { ready: guitarReady } = useGuitarAudio();
  const { favorites, toggleFavorite } = useFavoriteScales();
  const scaleSearchRef = useRef<ScaleSearchComboboxHandle>(null);
  const fretboardRef = useRef<FretboardHandle>(null);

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

  const activeIntervalSet = useMemo(
    () => (parsed.ok ? new Set(parsed.intervals) : new Set<number>()),
    [parsed],
  );
  const contextOnlySet = useMemo(() => new Set(contextOnlyIntervals), [contextOnlyIntervals]);

  // Maps dotKey → playSeq step index for play="custom".
  // Plays 3 notes per string ascending (E→A→D→…), 8 notes total, starting from the
  // first occurrence of the root on the low E string — the classic "first box" position.
  // Wraps into the next octave if the scale has fewer than 8 degrees.
  const playSeqMap = useMemo(() => {
    if (!parsed.ok) return new Map<string, number>();
    const map = new Map<string, number>();

    // Root fret on the low E string (openMidi=40, openPc=4)
    const eOpenMidi = SEVEN_STRING_HCV_MIDI_MAP['E']!;
    const rootFret   = ((tonicPitchClass - (eOpenMidi % 12)) % 12 + 12) % 12;
    const rootMidi   = eOpenMidi + rootFret;

    // 8 ascending MIDI values from root, wrapping to next octave as needed
    const TARGET = 8;
    const noteMidis: number[] = [];
    for (let oct = 0; noteMidis.length < TARGET; oct++) {
      for (const iv of parsed.intervals) {
        if (noteMidis.length >= TARGET) break;
        noteMidis.push(rootMidi + iv + oct * 12);
      }
    }

    // Assign strings ascending from E, 3 notes per string
    const STRING_ORDER = ['E', 'A', 'D', 'G', 'B', 'e'] as const;
    let strIdx = 0, countOnStr = 0;
    for (let step = 0; step < noteMidis.length; step++) {
      if (countOnStr === 3) { strIdx++; countOnStr = 0; }
      const tune = STRING_ORDER[strIdx];
      if (!tune) break;
      const fret = noteMidis[step]! - SEVEN_STRING_HCV_MIDI_MAP[tune]!;
      if (fret >= 0 && fret <= 24) map.set(`${tune}:${fret}`, step);
      countOnStr++;
    }

    return map;
  }, [parsed, tonicPitchClass]);

  const resolvedCatalogKey = useMemo(
    () => catalogKeyForActiveSteps(FLAT_SCALE_OPTIONS, activeSteps),
    [activeSteps],
  );

  // ── URL sync: push tonic + scale into the address bar whenever they change ──
  useEffect(() => {
    const noteSlug = noteToSlug(PITCH_CLASS_NAMES[tonicPitchClass] ?? 'A');
    if (resolvedCatalogKey === null) {
      // Custom interval set → encode steps as search param
      navigate(
        `/scales/custom/${noteSlug}?steps=${stepsToParam(activeSteps)}`,
        { replace: true },
      );
    } else {
      const scaleId = pickerKeyToScaleId(resolvedCatalogKey);
      const slug = scaleIdToSlug(scaleId);
      navigate(`/scales/${slug}/${noteSlug}`, { replace: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tonicPitchClass, resolvedCatalogKey, activeSteps]);

  const twoStringSection = useMemo(() => {
    const dIdx = matchDiatonicModeIndex(activeSteps);
    if (dIdx != null) {
      const minFret = -1;
      const maxFret = 4;
      const relabeled = relabelDiatonicPatterns(DIATONIC_TWO_STRING_BASE_PATTERNS, dIdx);
      const patterns =
        twoStringSort === 'lowPitch'
          ? sortTwoStringPatternsByBottomLeftMidiInView(
              relabeled,
              minFret,
              maxFret,
              5,
              tonicPitchClass,
            )
          : sortTwoStringPatternsByBottomLeftInView(relabeled, minFret, maxFret);
      return {
        patterns,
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
      const relabeled = relabelPentatonicPatterns(PENTATONIC_TWO_STRING_BASE_PATTERNS, pIdx);
      const patterns =
        twoStringSort === 'lowPitch'
          ? sortTwoStringPatternsByBottomLeftMidiInView(
              relabeled,
              minFret,
              maxFret,
              5,
              tonicPitchClass,
            )
          : sortTwoStringPatternsByBottomLeftInView(relabeled, minFret, maxFret);
      return {
        patterns,
        stringInterval: 5,
        minFret,
        maxFret,
        warpMinFret: -1,
        warpMaxFret: 4,
      };
    }
    return null;
  }, [activeSteps, twoStringSort, tonicPitchClass]);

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
    const r = rotateScaleMode(degreeSets.active, dir);
    if (!r) return;
    setDegreeSets((d) => ({
      active: r.steps,
      context: rotateIntervalSetWithActive(d.active, d.context, dir),
    }));
    setTonicPitchClass((t) => (t + r.tonicDelta + 144) % 12);
  }, [degreeSets.active]);

  const onTransposeKey = useCallback((dir: 1 | -1) => {
    setTonicPitchClass((t) => (t + dir + 1200) % 12);
  }, []);

  const onPickKeyFromInterval = (st: number) => {
    setTonicPitchClass((t) => (t + st) % 12);
  };

  // ── Chord quality / arpeggio ──────────────────────────────────────────────

  const chordQualities = useMemo(
    () => computeChordQualities(activeSteps),
    [activeSteps],
  );

  const onPlayChord = useCallback((rootSt: number) => {
    const info = chordQualities.get(rootSt);
    if (!info || !fretboardRef.current) return;
    fretboardRef.current.playChord([info.rootDeg, info.thirdDeg, info.fifthDeg]);
  }, [chordQualities]);

  const [hoveredChordRootSt, setHoveredChordRootSt] = useState<number | null>(null);

  const hoveredChordDegrees = useMemo(() => {
    if (hoveredChordRootSt === null) return undefined;
    const info = chordQualities.get(hoveredChordRootSt);
    if (!info) return undefined;
    return [info.rootDeg, info.thirdDeg, info.fifthDeg];
  }, [hoveredChordRootSt, chordQualities]);

  const onHoverChord = useCallback((rootSt: number | null) => {
    setHoveredChordRootSt(rootSt);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────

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
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
            />
          </div>
          <FretboardLabelModeToggle variant="minimal" value={labelKind} onChange={setLabelKind} />
          <button
            type="button"
            disabled={!guitarReady || !parsed.ok}
            onClick={() => fretboardRef.current?.play()}
            aria-label="Play scale arpeggio"
            title="Play scale arpeggio"
            className="inline-flex shrink-0 items-center justify-center rounded-md border border-stone-200/80 bg-white p-1.5 text-stone-800 shadow-sm hover:bg-stone-50 disabled:opacity-40 dark:border-stone-600 dark:bg-gray-800 dark:text-stone-100 dark:hover:bg-gray-700/80"
          >
            <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path d="M6.3 4.2c0-.8.9-1.3 1.6-.9l9.2 5.8c.7.4.7 1.4 0 1.8l-9.2 5.8c-.7.4-1.6-.1-1.6-.9V4.2z" />
            </svg>
          </button>
        </div>
        <ScaleAndDegreePicker
          activeSteps={activeSteps}
          contextSteps={contextSteps}
          onCycleStep={cycleStep}
          onRotateMode={onRotateMode}
          onRotateModeKeepPitches={onRotateModeKeepPitches}
          onTransposeKey={onTransposeKey}
          onPickKeyFromInterval={onPickKeyFromInterval}
          onPlayChord={onPlayChord}
          onHoverChord={onHoverChord}
          parseError={!parsed.ok ? parsed.error : null}
          tonicPitchClass={tonicPitchClass}
        />
      </div>

      {parsed.ok && (
        <section
          className="min-w-0 max-w-full"
          aria-label="Scale degrees on 7-string fretboard"
        >
          <Fretboard ref={fretboardRef}
            fluid
            frets="absolute"
            numFrets={24}
            openStringMidis={SEVEN_STRING_HCV_MIDI_MAP}
            tonic={PITCH_CLASS_NAMES[tonicPitchClass]}
            showWarps
            play="custom"
            showPlayButton={false}
            clickToPlay
            colorMode="interval"
            labelMode={labelKind === 'notes' ? 'pitch' : 'scale'}
            highlightDegrees={hoveredChordDegrees}
          >
            {SEVEN_STRING_HCV_TUNES.map((tune) => {
              const openPc       = SEVEN_STRING_HCV_MIDI_MAP[tune]! % 12;
              const openInterval = ((openPc - tonicPitchClass) % 12 + 12) % 12;
              const openIsActive = activeIntervalSet.has(openInterval);
              return (
                <FretboardString key={tune} tune={tune} open={openIsActive}>
                  {Array.from({ length: 24 }, (_, i) => {
                    const fret = i + 1;
                    const notePc = (openPc + fret) % 12;
                    const relToTonic = ((notePc - tonicPitchClass) % 12 + 12) % 12;
                    const dotKey = `${tune}:${fret}`;
                    if (activeIntervalSet.has(relToTonic)) {
                      const deg = parsed.intervalToDegree[relToTonic];
                      if (!deg) return null;
                      return (
                        <FretboardNote
                          key={fret}
                          fret={fret}
                          scaleDegree={deg}
                          playSeq={playSeqMap.get(dotKey)}
                        />
                      );
                    }
                    if (contextOnlySet.has(relToTonic)) {
                      const deg = contextIntervalToDegree[relToTonic];
                      if (!deg) return null;
                      return (
                        <FretboardNote
                          key={fret}
                          fret={fret}
                          scaleDegree={deg}
                          secondary
                        />
                      );
                    }
                    return null;
                  })}
                </FretboardString>
              );
            })}
          </Fretboard>
        </section>
      )}

      {parsed.ok && twoStringSection && (
        <section
          className="min-w-0 max-w-full"
          aria-labelledby="scales-two-string-patterns-heading"
        >
          {/* Centering wrapper — matches the desktop grid's max-width (2 × 480 + 32 gap). */}
          <div className="w-full md:mx-auto" style={{ maxWidth: '992px' }}>
          <div className="mb-3 flex min-w-0 max-w-full flex-wrap items-center justify-between gap-3">
            <h2
              id="scales-two-string-patterns-heading"
              className="min-w-0 text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              Two-string patterns
            </h2>
            <TwoStringPatternSortToggle value={twoStringSort} onChange={setTwoStringSort} />
          </div>
          <TwoStringPatternFretboard
            fluid
            maxWidth={480}
            showTitles={false}
            patterns={twoStringSection.patterns}
            stringInterval={twoStringSection.stringInterval}
            minFret={twoStringSection.minFret}
            maxFret={twoStringSection.maxFret}
            warpMinFret={twoStringSection.warpMinFret}
            warpMaxFret={twoStringSection.warpMaxFret}
            tonicPitchClass={tonicPitchClass}
            labelKind={labelKind}
          />
          </div>
        </section>
      )}
    </div>
  );
}
