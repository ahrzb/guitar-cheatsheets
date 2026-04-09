import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  canPlayGuitarPhrase,
  playGuitarPhrase,
  type GuitarPhraseSequence,
  type PlayGuitarPhraseHighlight,
} from '../audio/guitarPhrase';
import { unlockAudioContextSync } from '../audio/electricGuitar';
import { useGuitarAudio } from '../audio/useGuitarAudio';
import ChordDiagram from '../components/ChordDiagram';
import {
  TriadPlaybackInline,
  useTriadChordPlayback,
} from '../components/triadChordPlaybackUi';
import BassOnADegreeCombobox from '../components/BassOnADegreeCombobox';
import ReferenceScaleSearchCombobox from '../components/ReferenceScaleSearchCombobox';
import TriadOrganizeCombobox, {
  type TriadOrganizeMode,
} from '../components/TriadOrganizeCombobox';
import ShapeFilterFretboard, { type ShapeFilterCols } from '../components/ShapeFilterFretboard';
import type { AdgTriadShape, ChordDiagramChord, HoverMode } from '../types/chordDiagram';
import {
  FLAT_SCALE_OPTIONS,
  encodePickerKey,
  TRIAD_DIATONIC_CONTEXT_MODE_KEYS,
} from '../data/scaleHierarchy';
import { chromaticDegreeLabelFromTonicPc } from '../utils/chromaticDegreeLabels';
import { buildScaleFromPickerKey, scaleToHoverMode } from '../utils/catalogScale';
import {
  shapeGridAnchorCol,
  shapeGridWidth,
  shapeMatchesShapeGrid,
} from '../utils/shapeFilterADG';
import type { LayoutVoicingResult, Tone } from '../utils/voicingADG';
import {
  layoutRootPositionADG,
  layoutVoicingADG,
  rootPositionTones,
  rotateVoicingLeft,
} from '../utils/voicingADG';
import {
  diatonicTriadRoman,
  getDiatonicMatches,
  semitonesForChordDegreeLabel,
} from '../utils/triadDiatonic';

// Three-note triads on strings A · D · G
// centered: true — A string is always at col 0; negative = toward nut, positive = toward bridge.
// Labels are chord-relative scale degrees.
//
// String open pitches (semitones): A=0, D=5, G=10
// For a note N semitones above the chord root placed on A (fret a):
//   D_fret = a + (N - 5)
//   G_fret = a + (N - 10)

const S = [1, 2, 3]; // A · D · G

type ModeData = HoverMode;

const DEFAULT_TRIADS_SCALE_KEY = encodePickerKey('diatonic', 'church_modes', 'aeolian');

type QualityEntry = {
  name: string;
  formula: string;
  shapes: AdgTriadShape[];
};

type TriadGridItem = {
  shape: AdgTriadShape;
  qualityName: string;
  formula: string;
  roman: string;
  degreeIdx: number;
  rootIdx: number;
};

/** Movable A·D·G shape from voicing layout (drops engine debug fields). */
function adgShape(name: string, layout: LayoutVoicingResult): AdgTriadShape {
  return {
    name,
    frets: layout.frets,
    labels: layout.labels,
    displayStrings: S,
    centered: true,
  };
}

const defaultLayoutOpts = {};

/** Root + 1st + 2nd inversion (close voicing rotation on A·D·G). */
function adgThreePositionsSorted(
  intervals: number[],
  labels: string[],
  layoutOpts: object = defaultLayoutOpts,
) {
  const rootTones = rootPositionTones(
    intervals as [number, number, number],
    labels as [string, string, string],
  );
  const inv1 = rotateVoicingLeft(rootTones);
  const inv2 = rotateVoicingLeft(inv1);
  return [
    adgShape('Root pos.', layoutRootPositionADG({ tones: rootTones, ...layoutOpts })),
    adgShape('1st inv.', layoutVoicingADG({ tones: inv1, ...layoutOpts })),
    adgShape('2nd inv.', layoutVoicingADG({ tones: inv2, ...layoutOpts })),
  ];
}

/** Same for arbitrary string-order root tones (e.g. 1–5–2) with root on A (first tone = 0). */
function adgThreePositionsStringOrder(tonesRoot: Tone[], layoutOpts: object = defaultLayoutOpts) {
  const root = tonesRoot[0];
  if (root === undefined || root.semitones !== 0) {
    throw new Error('adgThreePositionsStringOrder: root tone on A must be semitone 0');
  }
  const tones = tonesRoot as [Tone, Tone, Tone];
  const inv1 = rotateVoicingLeft(tones);
  const inv2 = rotateVoicingLeft(inv1);
  return [
    adgShape('Root pos.', layoutRootPositionADG({ tones, ...layoutOpts })),
    adgShape('1st inv.', layoutVoicingADG({ tones: inv1, ...layoutOpts })),
    adgShape('2nd inv.', layoutVoicingADG({ tones: inv2, ...layoutOpts })),
  ];
}

/** Fret span: highest − lowest among played strings (numeric frets only; open string = 0). */
function fretSpread(shape: Pick<AdgTriadShape, 'frets'>) {
  const nums = shape.frets.filter((f): f is number => typeof f === 'number');
  if (nums.length === 0) return 0;
  return Math.max(...nums) - Math.min(...nums);
}

/** `1 · 3 · 5` → `1·3·5` */
function compactFormula(formula: string) {
  return formula.replace(/\s*·\s*/g, '·');
}

/** Root pos. → R, 1st inv. → 1st, … */
function shortVoicing(shapeName: string) {
  switch (shapeName) {
    case 'Root pos.':
      return 'R';
    case '1st inv.':
      return '1st';
    case '2nd inv.':
      return '2nd';
    default:
      return shapeName;
  }
}

// Key-aware scale degrees per string (dots). Requires mode + which scale degree is on A.
// Non-diatonic tones still get a label; ChordDiagram grays them out via scaleDotInScale.
function toScaleLabels(shape: AdgTriadShape, modeData: ModeData | null, filterDeg: number | null) {
  if (!modeData || filterDeg === null) return null;
  const chordLabels = shape.labels ?? [];
  const aInt = semitonesForChordDegreeLabel(chordLabels[1]);
  if (aInt === undefined) return null;
  const aPitch = modeData.intervals[filterDeg];
  if (aPitch === undefined) return null;
  const rootPitch = (aPitch - aInt + 12) % 12;
  const labels = [...chordLabels];
  /** @type {(boolean|null)[]} */ const inScale = Array(6).fill(null);
  for (const si of [1, 2, 3] as const) {
    const lbl = chordLabels[si];
    if (!lbl) continue;
    const st = semitonesForChordDegreeLabel(lbl);
    if (st === undefined) continue;
    const notePitch = (rootPitch + st) % 12;
    const degIdx = modeData.intervals.indexOf(notePitch);
    const diatonic = degIdx !== -1;
    labels[si] = diatonic
      ? (modeData.degrees[degIdx] ?? chromaticDegreeLabelFromTonicPc(notePitch))
      : chromaticDegreeLabelFromTonicPc(notePitch);
    inScale[si] = diatonic;
  }
  return { scaleDotLabels: labels, scaleDotInScale: inScale };
}

// ── Chord data ─────────────────────────────────────────────────────────────────

const QUALITIES: QualityEntry[] = [
  {
    name: 'Major',
    formula: '1 · 3 · 5',
    shapes: adgThreePositionsSorted([0, 4, 7], ['1', '3', '5']),
  },
  {
    name: 'Minor',
    formula: '1 · b3 · 5',
    shapes: adgThreePositionsSorted([0, 3, 7], ['1', 'b3', '5']),
  },
  {
    name: 'Diminished',
    formula: '1 · b3 · b5',
    shapes: adgThreePositionsSorted([0, 3, 6], ['1', 'b3', 'b5']),
  },
  {
    name: 'Augmented',
    formula: '1 · 3 · #5',
    shapes: adgThreePositionsSorted([0, 4, 8], ['1', '3', '#5']),
  },
  {
    name: 'Sus2',
    formula: '1 · 2 · 5',
    shapes: adgThreePositionsSorted([0, 2, 7], ['1', '2', '5']),
  },
  {
    name: 'Sus4',
    formula: '1 · 4 · 5',
    shapes: adgThreePositionsSorted([0, 5, 7], ['1', '4', '5']),
  },
  {
    name: 'Dominant 7',
    formula: '1 · 3 · b7 (no 5th)',
    shapes: adgThreePositionsSorted([0, 4, 10], ['1', '3', 'b7']),
  },
  {
    name: 'Major 7',
    formula: '1 · 3 · 7 (no 5th)',
    shapes: adgThreePositionsSorted([0, 4, 11], ['1', '3', '7']),
  },
  {
    name: 'Minor 7',
    formula: '1 · b3 · b7 (no 5th)',
    shapes: adgThreePositionsSorted([0, 3, 10], ['1', 'b3', 'b7']),
  },
  {
    name: 'Minor-major 7',
    formula: '1 · b3 · 7 (no 5th)',
    shapes: adgThreePositionsSorted([0, 3, 11], ['1', 'b3', '7']),
  },
  {
    name: 'Power add2',
    formula: '1 · 5 · 2',
    shapes: adgThreePositionsStringOrder([
      { semitones: 0, label: '1' },
      { semitones: 7, label: '5' },
      { semitones: 2, label: '2' },
    ]),
  },
  {
    name: 'Power add4',
    formula: '1 · 5 · 4',
    shapes: adgThreePositionsStringOrder([
      { semitones: 0, label: '1' },
      { semitones: 7, label: '5' },
      { semitones: 5, label: '4' },
    ]),
  },
  {
    name: 'Power add6',
    formula: '1 · 5 · 6',
    shapes: adgThreePositionsStringOrder([
      { semitones: 0, label: '1' },
      { semitones: 7, label: '5' },
      { semitones: 9, label: '6' },
    ]),
  },
  {
    name: 'Power add♭7',
    formula: '1 · 5 · b7',
    shapes: adgThreePositionsStringOrder([
      { semitones: 0, label: '1' },
      { semitones: 7, label: '5' },
      { semitones: 10, label: 'b7' },
    ]),
  },
  {
    name: 'Power add7',
    formula: '1 · 5 · 7',
    shapes: adgThreePositionsStringOrder([
      { semitones: 0, label: '1' },
      { semitones: 7, label: '5' },
      { semitones: 11, label: '7' },
    ]),
  },
  {
    name: 'Major cluster',
    formula: '1 · 2 · 3',
    shapes: adgThreePositionsSorted([0, 2, 4], ['1', '2', '3']),
  },
  {
    name: 'Minor cluster',
    formula: '1 · 2 · b3',
    shapes: adgThreePositionsSorted([0, 2, 3], ['1', '2', 'b3']),
  },
  {
    name: 'Phrygian cluster',
    formula: '1 · b2 · 3',
    shapes: adgThreePositionsSorted([0, 1, 4], ['1', 'b2', '3']),
  },
];

/** UI grouping for modification toggles (every `QUALITIES[].name` appears once). */
const CHORD_MODIFICATION_GROUPS = [
  { label: 'Triads', names: ['Major', 'Minor', 'Diminished', 'Augmented'] },
  { label: 'Sus', names: ['Sus2', 'Sus4'] },
  { label: '7th shells', names: ['Dominant 7', 'Major 7', 'Minor 7', 'Minor-major 7'] },
  { label: 'Power + add', names: ['Power add2', 'Power add4', 'Power add6', 'Power add♭7', 'Power add7'] },
  { label: 'Clusters', names: ['Major cluster', 'Minor cluster', 'Phrygian cluster'] },
];

const BASIC_TRIAD_NAMES = new Set(['Major', 'Minor', 'Diminished', 'Augmented']);

function standardModificationsOn() {
  return Object.fromEntries(
    QUALITIES.map((q) => [q.name, BASIC_TRIAD_NAMES.has(q.name)]),
  );
}

function defaultModificationsOn() {
  return standardModificationsOn();
}

function allModificationsOn() {
  return Object.fromEntries(QUALITIES.map((q) => [q.name, true]));
}

function allModificationsOff() {
  return Object.fromEntries(QUALITIES.map((q) => [q.name, false]));
}

function isRootPositionShape(shape: AdgTriadShape) {
  return shape.name === 'Root pos.';
}

type CountModificationCtx = {
  modeData: ModeData | null;
  filterDeg: number | null;
  maxSpread: number;
  groupByDegree: boolean;
  shapeFilterCols: ShapeFilterCols;
  shapeAnchorCol: number;
  shapeGridW: number;
  showInversions: boolean;
};

/**
 * How many diagrams this quality contributes under current filters (same rules as the main grid;
 * ignores which chord-type toggles are on).
 */
function countModificationCards(
  { name: qualityName, shapes }: QualityEntry,
  {
    modeData,
    filterDeg,
    maxSpread,
    groupByDegree,
    shapeFilterCols,
    shapeAnchorCol,
    shapeGridW,
    showInversions,
  }: CountModificationCtx,
) {
  let n = 0;
  for (const shape of shapes) {
    if (!showInversions && !isRootPositionShape(shape)) continue;
    if (fretSpread(shape) > maxSpread) continue;
    if (!shapeMatchesShapeGrid(shape, shapeFilterCols, shapeAnchorCol, shapeGridW)) continue;

    if (!groupByDegree) {
      if (!modeData) {
        n += 1;
        continue;
      }
      const matches = getDiatonicMatches(shape, qualityName, modeData.intervals);
      if (filterDeg !== null) {
        if (matches.some((m) => m.degreeIdx === filterDeg)) n += 1;
      } else {
        n += 1;
      }
      continue;
    }

    if (modeData) {
      const matches = getDiatonicMatches(shape, qualityName, modeData.intervals);
      for (const m of matches) {
        if (filterDeg !== null && m.degreeIdx !== filterDeg) continue;
        n += 1;
      }
    }
  }
  return n;
}

/** For each catalog mode: distinct scale degrees on A (low note) where this voicing is diatonic. */
function diatonicContextsForShape(shape: AdgTriadShape, qualityName: string) {
  const rows: { modeName: string; lowLabels: string[] }[] = [];
  for (const key of TRIAD_DIATONIC_CONTEXT_MODE_KEYS) {
    const scale = buildScaleFromPickerKey(key);
    const md = scaleToHoverMode(scale);
    const matches = getDiatonicMatches(shape, qualityName, md.intervals);
    if (matches.length === 0) continue;
    const lowIx = [...new Set(matches.map((m) => m.degreeIdx))].sort((a, b) => a - b);
    const lowLabels = lowIx
      .map((i) => md.degrees[i])
      .filter((x): x is string => x !== undefined);
    rows.push({ modeName: scale.label, lowLabels });
  }
  return rows;
}

/** Hover word at end of summary line: modes + low-A scale degrees in a tooltip. */
function NoScaleScalesHover({
  shape,
  qualityName,
}: {
  shape: AdgTriadShape;
  qualityName: string;
}) {
  const rows = diatonicContextsForShape(shape, qualityName);
  return (
    <span className="group/scales relative inline-block align-baseline">
      <span className="text-gray-400 dark:text-gray-600"> · </span>
      <span
        tabIndex={0}
        className="cursor-help border-b border-dotted border-indigo-600/90 font-sans text-[11px] font-medium text-indigo-700 outline-none hover:border-indigo-800 hover:text-indigo-900 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-indigo-400 dark:text-indigo-400 dark:hover:border-indigo-300 dark:hover:text-indigo-300 dark:focus-visible:ring-indigo-500"
      >
        scales
      </span>
      <div
        role="tooltip"
        className="invisible absolute bottom-[calc(100%+2px)] left-0 z-50 w-max max-w-[min(20rem,calc(100vw-2rem))] rounded-md border border-gray-600 bg-gray-950 px-2.5 py-2 font-sans text-[10px] leading-relaxed text-gray-100 shadow-xl opacity-0 transition-[opacity,visibility] duration-150 group-hover/scales:visible group-hover/scales:opacity-100 group-focus-within/scales:visible group-focus-within/scales:opacity-100"
      >
        <div className="mb-1 border-b border-gray-700 pb-1 text-[9px] font-semibold uppercase tracking-wide text-gray-400">
          Low A scale degrees by mode
        </div>
        {rows.length === 0 ? (
          <p className="text-gray-400">None in built-in modes.</p>
        ) : (
          <ul className="space-y-1">
            {rows.map(({ modeName, lowLabels }) => (
              <li key={modeName}>
                <span className="font-semibold text-white">{modeName}</span>
                <span className="text-gray-500"> — </span>
                <span className="font-mono text-amber-100/95">{lowLabels.join(', ')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </span>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

function TriadChordCard({
  chordForDiagram,
  hoverMode,
  hoverBassDegreeIdx,
  pitchContextLocked,
  guitarReady,
  scheduleTriadPhrase,
  captionTitle,
  wrapDiagramClass,
  children,
}: {
  chordForDiagram: AdgTriadShape;
  hoverMode: HoverMode | null;
  hoverBassDegreeIdx: number | null;
  pitchContextLocked: boolean;
  guitarReady: boolean;
  scheduleTriadPhrase: (
    sequence: GuitarPhraseSequence,
    highlight?: PlayGuitarPhraseHighlight,
  ) => void;
  captionTitle: string;
  wrapDiagramClass?: string;
  /** Caption text; play/arp appear only when `pitchContextLocked` (reference scale + bass on A or group by degree). */
  children?: ReactNode | null;
}) {
  const pb = useTriadChordPlayback(chordForDiagram, guitarReady, scheduleTriadPhrase);
  const diagram = (
    <ChordDiagram
      chord={chordForDiagram}
      hoverMode={hoverMode}
      hoverBassDegreeIdx={hoverBassDegreeIdx}
      playbackHighlightStringIndices={pb.playingStringIndices}
    />
  );
  const hasCaptionText =
    children != null && children !== false && children !== '';
  const showPlayback = pitchContextLocked;

  return (
    <>
      {wrapDiagramClass ? (
        <div className={wrapDiagramClass}>{diagram}</div>
      ) : (
        diagram
      )}
      {hasCaptionText || showPlayback ? (
        <div
          className="mt-1 max-w-full min-w-0 pl-1 font-mono text-[11px] leading-snug text-gray-600 dark:text-gray-400"
          title={captionTitle}
        >
          {hasCaptionText ? (
            <div className="min-w-0 break-words">{children}</div>
          ) : null}
          {showPlayback ? (
            <div className={hasCaptionText ? 'mt-0.5 min-w-0' : 'min-w-0'}>
              <TriadPlaybackInline {...pb} leadWithSeparator={false} />
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default function Triads() {
  const { ready: guitarReady } = useGuitarAudio();
  const cancelTriadPhraseRef = useRef<(() => void) | null>(null);
  const triadAudioSessionRef = useRef(0);

  const scheduleTriadPhrase = useCallback(
    (sequence: GuitarPhraseSequence, highlight?: PlayGuitarPhraseHighlight) => {
      if (!guitarReady || !canPlayGuitarPhrase(sequence)) return;
      unlockAudioContextSync();
      cancelTriadPhraseRef.current?.();
      const session = ++triadAudioSessionRef.current;
      cancelTriadPhraseRef.current = playGuitarPhrase({
        bpm: 72,
        sequence,
        gapBeats: 0.06,
        highlight: highlight
          ? {
              onAttack: (p) => {
                if (session !== triadAudioSessionRef.current) return;
                highlight.onAttack(p);
              },
              onRelease: (p) => {
                if (session !== triadAudioSessionRef.current) return;
                highlight.onRelease(p);
              },
            }
          : undefined,
      });
    },
    [guitarReady],
  );

  useEffect(() => {
    return () => {
      triadAudioSessionRef.current += 1;
      cancelTriadPhraseRef.current?.();
      cancelTriadPhraseRef.current = null;
    };
  }, []);

  const [triadScaleKey, setTriadScaleKey] = useState<string | null>(DEFAULT_TRIADS_SCALE_KEY);
  const [filterDeg, setFilterDeg] = useState<number | null>(null); // index into modeData.intervals
  const [maxSpread, setMaxSpread] = useState(6);
  /** [A col, D col | null, G col | null]; null state → derive from anchor */
  const [shapeFilterCols, setShapeFilterCols] = useState<ShapeFilterCols | null>(null);
  /** 'quality' = sections by triad quality; 'degree' = by scale degree on A (only when a mode is selected) */
  const [groupBy, setGroupBy] = useState<TriadOrganizeMode>('quality');
  const [modificationsOn, setModificationsOn] = useState<Record<string, boolean>>(() =>
    defaultModificationsOn(),
  );
  /** When false, only root-position voicings (hide 1st / 2nd inv.). */
  const [showInversions, setShowInversions] = useState(true);
  const [modsSectionOpen, setModsSectionOpen] = useState(false);
  const [shapeFilterSectionOpen, setShapeFilterSectionOpen] = useState(false);
  const [maxSpreadSectionOpen, setMaxSpreadSectionOpen] = useState(false);

  const shapeAnchorCol = shapeGridAnchorCol(maxSpread);
  const shapeGridW = shapeGridWidth(maxSpread);
  const effectiveShapeCols = useMemo<ShapeFilterCols>(
    () => shapeFilterCols ?? [shapeAnchorCol, null, null],
    [shapeFilterCols, shapeAnchorCol],
  );
  const shapeFilterActive =
    effectiveShapeCols[1] != null || effectiveShapeCols[2] != null;

  useEffect(() => {
    setShapeFilterCols(null);
  }, [maxSpread]);

  const modeData = useMemo((): ModeData | null => {
    if (triadScaleKey == null) return null;
    return scaleToHoverMode(buildScaleFromPickerKey(triadScaleKey));
  }, [triadScaleKey]);

  const modsEnabledCount = useMemo(
    () => QUALITIES.reduce((n, q) => n + (modificationsOn[q.name] ? 1 : 0), 0),
    [modificationsOn],
  );

  /** Absolute pitch is fixed when a reference mode is set and (group by degree or bass-on-A is chosen). */
  const pitchContextLocked = Boolean(
    modeData && (groupBy === 'degree' || filterDeg !== null),
  );

  const modificationCounts = useMemo(() => {
    const groupByDegree = Boolean(modeData && groupBy === 'degree');
    const ctx = {
      modeData,
      filterDeg,
      maxSpread,
      groupByDegree,
      shapeFilterCols: effectiveShapeCols,
      shapeAnchorCol,
      shapeGridW,
      showInversions,
    };
    return Object.fromEntries(QUALITIES.map((q) => [q.name, countModificationCards(q, ctx)]));
  }, [
    modeData,
    filterDeg,
    maxSpread,
    groupBy,
    effectiveShapeCols,
    shapeAnchorCol,
    shapeGridW,
    showInversions,
  ]);

  return (
    <div className="w-full min-w-0 max-w-full space-y-8">
      <div className="w-full min-w-0 max-w-full">
        <ReferenceScaleSearchCombobox
          flatOptions={FLAT_SCALE_OPTIONS}
          value={triadScaleKey ?? ''}
          isCustom={triadScaleKey === null}
          onPick={(picked) => {
            setTriadScaleKey(picked);
            setFilterDeg(null);
          }}
          onClear={() => {
            setTriadScaleKey(null);
            setFilterDeg(null);
            setGroupBy('quality');
          }}
          containerClassName="relative w-full min-w-0 max-w-full"
          inputAriaLabel="Search or choose a reference scale for triads"
          continuation={
            modeData ? (
              <>
                <BassOnADegreeCombobox
                  degrees={modeData.degrees}
                  value={filterDeg}
                  onPick={setFilterDeg}
                  containerClassName="relative shrink-0 self-stretch"
                  inputAriaLabel="Bass on A"
                  isTrailingShellSegment={false}
                />
                <div
                  className="w-px shrink-0 self-stretch bg-stone-200 dark:bg-stone-600"
                  aria-hidden
                />
                <TriadOrganizeCombobox
                  value={groupBy}
                  onPick={setGroupBy}
                />
              </>
            ) : undefined
          }
        />
      </div>

      {/* ── Filter bar ── */}
      <div className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/75 dark:shadow-inner dark:shadow-black/20">
        <div className="w-full min-w-0">
          <button
            type="button"
            onClick={() => setMaxSpreadSectionOpen((o) => !o)}
            className="-ml-0.5 flex min-w-0 items-center gap-2 rounded-md py-0.5 pl-0.5 pr-2 text-left transition-colors hover:bg-gray-200/60 dark:hover:bg-gray-800/70"
            aria-expanded={maxSpreadSectionOpen}
            aria-controls="triads-max-spread-panel"
            id="triads-max-spread-heading"
          >
            <span className="w-3 shrink-0 text-[10px] font-mono text-gray-400" aria-hidden>
              {maxSpreadSectionOpen ? '▼' : '▶'}
            </span>
            <span className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Max fret spread
            </span>
            <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500">
              {maxSpread}
            </span>
          </button>
          {maxSpreadSectionOpen && (
            <div
              id="triads-max-spread-panel"
              className="mt-3 min-w-0"
              role="region"
              aria-labelledby="triads-max-spread-heading"
            >
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={maxSpread}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isFinite(v)) return;
                    setMaxSpread(Math.min(18, Math.max(0, v)));
                  }}
                  className="w-16 rounded border border-gray-300 bg-white px-2 py-1 font-mono text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-950 dark:text-gray-100"
                  aria-label="Maximum fret span"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">frets (max − min)</span>
              </div>
            </div>
          )}
        </div>

        <div className="w-full min-w-0 border-t border-gray-200 pt-4 dark:border-gray-700">
          <button
            type="button"
            onClick={() => setShapeFilterSectionOpen((o) => !o)}
            className="-ml-0.5 flex min-w-0 items-center gap-2 rounded-md py-0.5 pl-0.5 pr-2 text-left transition-colors hover:bg-gray-200/60 dark:hover:bg-gray-800/70"
            aria-expanded={shapeFilterSectionOpen}
            aria-controls="triads-shape-filter-panel"
            id="triads-shape-filter-heading"
          >
            <span className="w-3 shrink-0 text-[10px] font-mono text-gray-400" aria-hidden>
              {shapeFilterSectionOpen ? '▼' : '▶'}
            </span>
            <span className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Shape filter
            </span>
            {shapeFilterActive && (
              <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">on</span>
            )}
          </button>
          {shapeFilterSectionOpen && (
            <div
              id="triads-shape-filter-panel"
              className="mt-3 min-w-0"
              role="region"
              aria-labelledby="triads-shape-filter-heading"
            >
              <ShapeFilterFretboard
                maxSpread={maxSpread}
                selectedCols={effectiveShapeCols}
                onChange={setShapeFilterCols}
                scaleMode={modeData}
                scalePreviewDegreeOnA={filterDeg}
              />
            </div>
          )}
        </div>

        <div className="w-full min-w-0 border-t border-gray-200 pt-4 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-3 gap-y-2">
            <button
              type="button"
              onClick={() => setModsSectionOpen((o) => !o)}
              className="-ml-0.5 flex min-w-0 items-center gap-2 rounded-md py-0.5 pl-0.5 pr-2 text-left transition-colors hover:bg-gray-200/60 dark:hover:bg-gray-800/70"
              aria-expanded={modsSectionOpen}
              aria-controls="triads-chord-modifications-panel"
              id="triads-chord-modifications-heading"
            >
              <span className="text-[10px] font-mono text-gray-400 w-3 shrink-0" aria-hidden>
                {modsSectionOpen ? '▼' : '▶'}
              </span>
              <span className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Chord modifications
              </span>
              <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500">
                ({modsEnabledCount}/{QUALITIES.length} on)
              </span>
            </button>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={showInversions}
                onClick={() => setShowInversions((v) => !v)}
                title={
                  showInversions
                    ? 'Showing root, 1st, and 2nd inversion'
                    : 'Root position only (hide inversions)'
                }
                className={`rounded border px-2 py-1 font-medium transition-colors ${
                  showInversions
                    ? 'border-gray-800 bg-gray-800 text-white dark:border-amber-600 dark:bg-amber-600 dark:text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-500 dark:border-gray-600 dark:bg-gray-950/80 dark:text-gray-300 dark:hover:border-gray-500 dark:hover:bg-gray-900'
                }`}
              >
                Inversions
              </button>
              <span className="text-gray-300 dark:text-gray-600" aria-hidden>
                |
              </span>
              <span className="flex flex-wrap items-center gap-x-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setModificationsOn(allModificationsOn())}
                  className="font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  All on
                </button>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <button
                  type="button"
                  onClick={() => setModificationsOn(standardModificationsOn())}
                  title="Major, Minor, Diminished, Augmented only"
                  className="font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  Standard
                </button>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <button
                  type="button"
                  onClick={() => setModificationsOn(allModificationsOff())}
                  className="font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  All off
                </button>
              </span>
            </div>
          </div>
          {modsSectionOpen && (
            <div
              id="triads-chord-modifications-panel"
              className="space-y-2.5 mt-3"
              role="region"
              aria-labelledby="triads-chord-modifications-heading"
            >
              {CHORD_MODIFICATION_GROUPS.map(({ label, names }) => (
                <div key={label} className="flex flex-wrap items-start gap-x-3 gap-y-1">
                  <span className="w-[5.5rem] shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                    {label}
                  </span>
                  <div className="flex flex-wrap gap-1 min-w-0">
                    {names.map((name) => {
                      const on = modificationsOn[name];
                      const count = modificationCounts[name] ?? 0;
                      return (
                        <button
                          key={name}
                          type="button"
                          title={`${count} voicing${count === 1 ? '' : 's'} with current filters`}
                          onClick={() =>
                            setModificationsOn((prev) => ({ ...prev, [name]: !prev[name] }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-xs transition-colors ${
                            on
                              ? 'border-gray-800 bg-gray-800 text-white dark:border-amber-600 dark:bg-amber-600 dark:text-white'
                              : 'border-gray-300 bg-white text-gray-600 hover:border-gray-500 hover:text-gray-900 dark:border-gray-600 dark:bg-gray-950/80 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:bg-gray-900 dark:hover:text-gray-200'
                          }`}
                        >
                          <span>{name}</span>
                          <span
                            className={`min-w-[1.1rem] rounded px-1 text-center text-[10px] font-bold leading-none tabular-nums ${
                              on
                                ? 'bg-white/25 text-white'
                                : 'bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Chord groups ── */}
      <div className="space-y-10">
        {modeData && groupBy === 'degree'
          ? (() => {
              const buckets: TriadGridItem[][] = Array.from(
                { length: modeData.intervals.length },
                () => [],
              );
              for (const { name: qualityName, formula, shapes } of QUALITIES) {
                if (!modificationsOn[qualityName]) continue;
                for (const shape of shapes) {
                  if (!showInversions && !isRootPositionShape(shape)) continue;
                  if (fretSpread(shape) > maxSpread) continue;
                  if (
                    !shapeMatchesShapeGrid(shape, effectiveShapeCols, shapeAnchorCol, shapeGridW)
                  ) {
                    continue;
                  }
                  const matches = getDiatonicMatches(shape, qualityName, modeData.intervals);
                  for (const m of matches) {
                    if (filterDeg !== null && m.degreeIdx !== filterDeg) continue;
                    const row = buckets[m.rootIdx];
                    if (!row) continue;
                    row.push({
                      shape,
                      qualityName,
                      formula,
                      roman: m.roman,
                      degreeIdx: m.degreeIdx,
                      rootIdx: m.rootIdx,
                    });
                  }
                }
              }
              return buckets.map((items, rootIdx) => {
                if (items.length === 0) return null;
                const rootDegSym = modeData.degrees[rootIdx] ?? '';
                const sectionRoman = diatonicTriadRoman(modeData.intervals, rootIdx);
                return (
                  <div key={`root-${rootIdx}`}>
                    <div className="mb-4">
                      <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="font-mono text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                          {sectionRoman}
                        </span>
                        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          rooted on{' '}
                          <span className="font-mono text-gray-800 dark:text-gray-300">{rootDegSym}</span>
                        </span>
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-6 sm:gap-x-8 gap-y-8 items-start justify-start">
                      {items.map(({ shape, qualityName: qn, formula: fq, roman, degreeIdx: dIdx, rootIdx: rIdx }) => {
                        const scaled = toScaleLabels(shape, modeData, dIdx);
                        const chordForDiagram = scaled
                          ? { ...shape, scaleDotLabels: scaled.scaleDotLabels, scaleDotInScale: scaled.scaleDotInScale }
                          : { ...shape, scaleDotLabels: null, scaleDotInScale: null };
                        const bassDeg = modeData.degrees[dIdx] ?? '';
                        return (
                          <div
                            key={`${qn}-${shape.name}-r${rIdx}-a${dIdx}`}
                            className="flex min-w-0 w-full max-w-full flex-col items-stretch sm:max-w-full sm:w-fit sm:min-w-[17rem]"
                          >
                            <TriadChordCard
                              chordForDiagram={chordForDiagram}
                              hoverMode={modeData}
                              hoverBassDegreeIdx={dIdx}
                              pitchContextLocked={pitchContextLocked}
                              guitarReady={guitarReady}
                              scheduleTriadPhrase={scheduleTriadPhrase}
                              captionTitle={`${qn} · ${fq} · ${roman} · ${shape.name} · A string ${bassDeg}`}
                            >
                              <span className="font-sans font-semibold text-gray-800 dark:text-gray-200">{qn}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{compactFormula(fq)}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">{roman}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{shortVoicing(shape.name)}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>A={bassDeg}</span>
                            </TriadChordCard>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()
          : QUALITIES.map(({ name: qualityName, formula, shapes }) => {
              if (!modificationsOn[qualityName]) return null;
              const processed = shapes.map((shape) => {
                const spreadOk = fretSpread(shape) <= maxSpread;
                const shapeOk = shapeMatchesShapeGrid(
                  shape,
                  effectiveShapeCols,
                  shapeAnchorCol,
                  shapeGridW,
                );
                const invOk = showInversions || isRootPositionShape(shape);

                if (!modeData) return { shape, label: null, show: spreadOk && shapeOk && invOk };

                const matches = getDiatonicMatches(shape, qualityName, modeData.intervals);

                if (filterDeg !== null) {
                  const hit = matches.find((m) => m.degreeIdx === filterDeg);
                  return {
                    shape,
                    label: hit?.roman ?? null,
                    show: !!hit && spreadOk && shapeOk && invOk,
                  };
                }
                return { shape, label: null, show: spreadOk && shapeOk && invOk };
              });

              const visible = processed.filter((p) => p.show);
              if (visible.length === 0) return null;

              return (
                <div key={qualityName}>
                  <div className="mb-4">
                    <h3 className="flex items-baseline gap-2 text-sm font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-300">
                      <span className="text-base font-bold text-gray-900 dark:text-gray-100">{qualityName}</span>
                      <span className="font-normal normal-case tracking-normal text-gray-400 dark:text-gray-500">
                        {formula}
                      </span>
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-6 sm:gap-x-8 gap-y-8 items-start justify-start">
                    {visible.map(({ shape, label }) => {
                      const scaled =
                        modeData && filterDeg !== null
                          ? toScaleLabels(shape, modeData, filterDeg)
                          : null;
                      const chordForDiagram = scaled
                        ? { ...shape, scaleDotLabels: scaled.scaleDotLabels, scaleDotInScale: scaled.scaleDotInScale }
                        : { ...shape, scaleDotLabels: null, scaleDotInScale: null };
                      return (
                        <div
                          key={shape.name}
                          className="flex min-w-0 w-full max-w-full flex-col items-stretch sm:max-w-full sm:w-fit sm:min-w-[17rem]"
                        >
                          {label && modeData && filterDeg !== null ? (
                            <TriadChordCard
                              chordForDiagram={chordForDiagram}
                              hoverMode={modeData}
                              hoverBassDegreeIdx={filterDeg}
                              pitchContextLocked={pitchContextLocked}
                              guitarReady={guitarReady}
                              scheduleTriadPhrase={scheduleTriadPhrase}
                              captionTitle={`${qualityName} · ${formula} · ${label} · ${shape.name} · A string ${modeData.degrees[filterDeg]}`}
                              wrapDiagramClass="inline-block max-w-full min-w-0 self-start"
                            >
                              <span className="font-sans font-semibold text-gray-800 dark:text-gray-200">
                                {qualityName}
                              </span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{compactFormula(formula)}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">{label}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{shortVoicing(shape.name)}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>A={modeData.degrees[filterDeg]}</span>
                            </TriadChordCard>
                          ) : !modeData ? (
                            <TriadChordCard
                              chordForDiagram={chordForDiagram}
                              hoverMode={null}
                              hoverBassDegreeIdx={null}
                              pitchContextLocked={pitchContextLocked}
                              guitarReady={guitarReady}
                              scheduleTriadPhrase={scheduleTriadPhrase}
                              captionTitle={`${qualityName} · ${formula} · ${shape.name}`}
                              wrapDiagramClass="inline-block max-w-full min-w-0 self-start"
                            >
                              <span className="font-sans font-semibold text-gray-800 dark:text-gray-200">
                                {qualityName}
                              </span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{compactFormula(formula)}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{shortVoicing(shape.name)}</span>
                              <NoScaleScalesHover shape={shape} qualityName={qualityName} />
                            </TriadChordCard>
                          ) : (
                            <TriadChordCard
                              chordForDiagram={chordForDiagram}
                              hoverMode={null}
                              hoverBassDegreeIdx={null}
                              pitchContextLocked={pitchContextLocked}
                              guitarReady={guitarReady}
                              scheduleTriadPhrase={scheduleTriadPhrase}
                              captionTitle={`${qualityName} · ${formula} · ${shape.name}`}
                              wrapDiagramClass="inline-block max-w-full min-w-0 self-start"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
      </div>
    </div>
  );
}
