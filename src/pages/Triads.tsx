import { useEffect, useMemo, useState } from 'react';
import ChordDiagram from '../components/ChordDiagram';
import ShapeFilterFretboard, { type ShapeFilterCols } from '../components/ShapeFilterFretboard';
import type { ChordDiagramChord, HoverMode } from '../types/chordDiagram';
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

// Three-note triads on strings A · D · G
// centered: true — A string is always at col 0; negative = toward nut, positive = toward bridge.
// Labels are chord-relative scale degrees.
//
// String open pitches (semitones): A=0, D=5, G=10
// For a note N semitones above the chord root placed on A (fret a):
//   D_fret = a + (N - 5)
//   G_fret = a + (N - 10)

const S = [1, 2, 3]; // A · D · G

// ── Mode / scale data ──────────────────────────────────────────────────────────

const MODES = {
  'Natural Minor': { intervals: [0,2,3,5,7,8,10],  degrees: ['1','2','b3','4','5','b6','b7'] },
  'Harmonic Minor': { intervals: [0,2,3,5,7,8,11], degrees: ['1','2','b3','4','5','b6','7'] },
  /** Modes 2–7 of harmonic minor (rotations). */
  'Hm · Locrian nat.6': { intervals: [0,1,3,5,6,9,10], degrees: ['1','b2','b3','4','b5','6','b7'] },
  'Hm · Ionian #5': { intervals: [0,2,4,5,8,9,11], degrees: ['1','2','3','4','#5','6','7'] },
  'Hm · Dorian #4': { intervals: [0,2,3,6,7,9,10], degrees: ['1','2','b3','#4','5','6','b7'] },
  'Hm · Phrygian dominant': { intervals: [0,1,4,5,7,8,10], degrees: ['1','b2','3','4','5','b6','b7'] },
  'Hm · Lydian #2': { intervals: [0,3,4,6,7,9,11], degrees: ['1','#2','3','#4','5','6','7'] },
  'Hm · Ultra Locrian': { intervals: [0,1,3,4,6,8,9], degrees: ['1','b2','b3','3','b5','b6','6'] },
  'Major':         { intervals: [0,2,4,5,7,9,11],  degrees: ['1','2','3','4','5','6','7']   },
  'Dorian':        { intervals: [0,2,3,5,7,9,10],  degrees: ['1','2','b3','4','5','6','b7'] },
  'Phrygian':      { intervals: [0,1,3,5,7,8,10],  degrees: ['1','b2','b3','4','5','b6','b7'] },
  'Lydian':        { intervals: [0,2,4,6,7,9,11],  degrees: ['1','2','3','#4','5','6','7']  },
  'Mixolydian':    { intervals: [0,2,4,5,7,9,10],  degrees: ['1','2','3','4','5','6','b7']  },
  'Locrian':       { intervals: [0,1,3,5,6,8,10],      degrees: ['1','b2','b3','4','b5','b6','b7'] },
};

/** Scale family → which MODES keys belong to it (filter UI: scale type → mode). */
const SCALE_TYPES = {
  diatonic: {
    label: 'Diatonic (major & modes)',
    modeKeys: [
      'Major',
      'Dorian',
      'Phrygian',
      'Lydian',
      'Mixolydian',
      'Natural Minor',
      'Locrian',
    ],
  },
  harmonic_minor: {
    label: 'Harmonic minor',
    modeKeys: [
      'Harmonic Minor',
      'Hm · Locrian nat.6',
      'Hm · Ionian #5',
      'Hm · Dorian #4',
      'Hm · Phrygian dominant',
      'Hm · Lydian #2',
      'Hm · Ultra Locrian',
    ],
  },
};

type ModeKey = keyof typeof MODES;
type ScaleTypeKey = keyof typeof SCALE_TYPES;
type ModeData = HoverMode;

export type AdgTriadShape = ChordDiagramChord & {
  displayStrings: readonly number[];
  centered: boolean;
};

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

// Semitone intervals above chord root for each degree label
const LABEL_ST = {
  '1':0, 'b2':1, '2':2, '#2':3, 'b3':3, '3':4, '4':5,
  'b5':6, '5':7, '#5':8, 'b6':8, '6':9, 'b7':10, '7':11,
};

type LabelDegreeKey = keyof typeof LABEL_ST;

function semitonesForDegreeLabel(lbl: string | null | undefined): number | undefined {
  if (lbl == null || !(lbl in LABEL_ST)) return undefined;
  return LABEL_ST[lbl as LabelDegreeKey];
}

const ROMAN = ['I','II','III','IV','V','VI','VII'] as const;

function makeRoman(degIdx: number, quality: string): string {
  const r = ROMAN[((degIdx % 7) + 7) % 7];
  if (r === undefined) return '?';
  switch (quality) {
    case 'Major':       return r;
    case 'Minor':       return r.toLowerCase();
    case 'Diminished':  return r.toLowerCase() + '°';
    case 'Augmented':   return r + '+';
    case 'Sus2':        return r + 'sus2';
    case 'Sus4':        return r + 'sus4';
    case 'Dominant 7':  return r + '7';
    case 'Major 7':     return r + 'maj7';
    case 'Minor 7':     return r.toLowerCase() + '7';
    case 'Minor-major 7': return r.toLowerCase() + 'maj7';
    default:            return r;
  }
}

/** Diatonic triad on this scale step → harmonic-analysis Roman (i, ii°, III, …). */
function diatonicTriadRoman(modeIntervals: number[], rootIdx: number): string {
  const r = ((rootIdx % 7) + 7) % 7;
  const p0 = modeIntervals[r];
  const p1 = modeIntervals[(r + 2) % 7];
  const p2 = modeIntervals[(r + 4) % 7];
  if (p0 === undefined || p1 === undefined || p2 === undefined) return '';
  const third = (p1 - p0 + 12) % 12;
  const fifth = (p2 - p0 + 12) % 12;
  const num = ROMAN[r];
  if (num === undefined) return '';
  if (third === 3 && fifth === 7) return num.toLowerCase();
  if (third === 4 && fifth === 7) return num;
  if (third === 3 && fifth === 6) return `${num.toLowerCase()}°`;
  if (third === 4 && fifth === 8) return `${num}+`;
  return num.toLowerCase();
}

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

// Returns diatonic placements: degreeIdx = scale degree on A string; rootIdx = chord root's scale degree (Roman class).
function getDiatonicMatches(
  shape: AdgTriadShape,
  qualityName: string,
  modeIntervals: number[],
): { degreeIdx: number; rootIdx: number; roman: string }[] {
  const labels = shape.labels ?? [];
  const aInt = semitonesForDegreeLabel(labels[1]);
  if (aInt === undefined) return [];
  const noteInts = [1, 2, 3].map((i) => semitonesForDegreeLabel(labels[i]));
  if (noteInts.some((n) => n === undefined)) return [];
  const notes = noteInts as number[];

  const matches: { degreeIdx: number; rootIdx: number; roman: string }[] = [];
  for (let di = 0; di < 7; di++) {
    const aPitch = modeIntervals[di];
    if (aPitch === undefined) continue;
    const rootPitch = (aPitch - aInt + 12) % 12;

    const rootIdx = modeIntervals.indexOf(rootPitch);
    if (rootIdx === -1) continue;

    if (!notes.every(ci => modeIntervals.includes((rootPitch + ci) % 12))) continue;

    const roman = makeRoman(rootIdx, qualityName);
    matches.push({
      degreeIdx: di,
      rootIdx,
      roman,
    });
  }
  return matches;
}

/** Pitch class from tonic → default spelling when not in the mode (parallel naming). */
const CHROMATIC_DEGREE_FROM_TONIC = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

function chromaticLabelFromTonic(pc: number): string {
  return CHROMATIC_DEGREE_FROM_TONIC[((pc % 12) + 12) % 12] ?? '1';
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
  const aInt = semitonesForDegreeLabel(chordLabels[1]);
  if (aInt === undefined) return null;
  const aPitch = modeData.intervals[filterDeg];
  if (aPitch === undefined) return null;
  const rootPitch = (aPitch - aInt + 12) % 12;
  const labels = [...chordLabels];
  /** @type {(boolean|null)[]} */ const inScale = Array(6).fill(null);
  for (const si of [1, 2, 3] as const) {
    const lbl = chordLabels[si];
    if (!lbl) continue;
    const st = semitonesForDegreeLabel(lbl);
    if (st === undefined) continue;
    const notePitch = (rootPitch + st) % 12;
    const degIdx = modeData.intervals.indexOf(notePitch);
    const diatonic = degIdx !== -1;
    labels[si] = diatonic
      ? (modeData.degrees[degIdx] ?? chromaticLabelFromTonic(notePitch))
      : chromaticLabelFromTonic(notePitch);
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

/** For each built-in mode: distinct scale degrees on A (low note) where this voicing is diatonic. */
function diatonicContextsForShape(shape: AdgTriadShape, qualityName: string) {
  const rows: { modeName: string; lowLabels: string[] }[] = [];
  for (const modeName of Object.keys(MODES) as ModeKey[]) {
    const md = MODES[modeName];
    const matches = getDiatonicMatches(shape, qualityName, md.intervals);
    if (matches.length === 0) continue;
    const lowIx = [...new Set(matches.map((m) => m.degreeIdx))].sort((a, b) => a - b);
    const lowLabels = lowIx.map((i) => md.degrees[i]).filter((x): x is string => x !== undefined);
    rows.push({ modeName, lowLabels });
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

export default function Triads() {
  const [scaleTypeId, setScaleTypeId] = useState<ScaleTypeKey | null>('diatonic');
  const [modeName, setModeName] = useState<ModeKey | ''>('Natural Minor');
  const [filterDeg, setFilterDeg] = useState<number | null>(null); // 0-6 index into mode degrees
  const [maxSpread, setMaxSpread] = useState(6);
  /** [A col, D col | null, G col | null]; null state → derive from anchor */
  const [shapeFilterCols, setShapeFilterCols] = useState<ShapeFilterCols | null>(null);
  /** 'quality' = sections by chord type; 'degree' = by scale degree on A (only when a mode is selected) */
  const [groupBy, setGroupBy]     = useState('quality');
  const [modificationsOn, setModificationsOn] = useState<Record<string, boolean>>(() =>
    defaultModificationsOn(),
  );
  /** When false, only root-position voicings (hide 1st / 2nd inv.). */
  const [showInversions, setShowInversions] = useState(true);
  const [modsSectionOpen, setModsSectionOpen] = useState(true);
  const [shapeFilterSectionOpen, setShapeFilterSectionOpen] = useState(false);

  const shapeAnchorCol = shapeGridAnchorCol(maxSpread);
  const shapeGridW = shapeGridWidth(maxSpread);
  const effectiveShapeCols: ShapeFilterCols = shapeFilterCols ?? [
    shapeAnchorCol,
    null,
    null,
  ];
  const shapeFilterActive =
    effectiveShapeCols[1] != null || effectiveShapeCols[2] != null;

  useEffect(() => {
    setShapeFilterCols(null);
  }, [maxSpread]);

  const modeData: ModeData | null =
    scaleTypeId != null && modeName !== '' && modeName in MODES ? MODES[modeName as ModeKey] : null;

  const modsEnabledCount = useMemo(
    () => QUALITIES.reduce((n, q) => n + (modificationsOn[q.name] ? 1 : 0), 0),
    [modificationsOn],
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
    shapeFilterCols,
    shapeAnchorCol,
    shapeGridW,
    showInversions,
  ]);

  return (
    <div className="w-full min-w-0 max-w-full">
      <h2 className="mb-1 text-lg font-semibold uppercase tracking-wide text-gray-700 dark:text-gray-200">
        Triads — A · D · G strings
      </h2>
      <p className="mb-6 text-xs text-gray-400 dark:text-gray-500">
        All movable shapes. A string at fret 0; negative = toward nut, positive = toward bridge.
      </p>

      {/* ── Filter bar ── */}
      <div className="mb-8 flex flex-col gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/75 dark:shadow-inner dark:shadow-black/20">
        <div className="flex flex-wrap items-start gap-6">
        {/* Scale type → mode → low note (A) */}
        <div>
          <div className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Scale type
          </div>
          <select
            value={scaleTypeId ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) {
                setScaleTypeId(null);
                setModeName('');
                setFilterDeg(null);
                setGroupBy('quality');
                return;
              }
              const st = v as ScaleTypeKey;
              setScaleTypeId(st);
              const keys = SCALE_TYPES[st].modeKeys;
              const first = keys[0];
              setModeName((prev) =>
                keys.includes(prev) ? prev : first != null ? (first as ModeKey) : '',
              );
              setFilterDeg(null);
            }}
            className="min-w-[12rem] rounded border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-950 dark:text-gray-100"
          >
            <option value="">(no scale)</option>
            {Object.entries(SCALE_TYPES).map(([id, { label }]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {scaleTypeId && (
          <div>
            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Mode
            </div>
            <select
              value={modeName}
              onChange={(e) => {
                setModeName(e.target.value as ModeKey);
                setFilterDeg(null);
              }}
              className="min-w-[11rem] rounded border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-950 dark:text-gray-100"
            >
              {(SCALE_TYPES[scaleTypeId].modeKeys as ModeKey[]).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>
        )}

        {modeData && (
          <div>
            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Low note (A string)
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setFilterDeg(null)}
                className={`rounded border px-2 py-1 text-xs transition-colors ${
                  filterDeg === null
                    ? 'border-gray-800 bg-gray-800 text-white dark:border-amber-600 dark:bg-amber-600 dark:text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-500 dark:border-gray-600 dark:bg-gray-950/80 dark:text-gray-300 dark:hover:border-gray-500 dark:hover:bg-gray-900'
                }`}
              >
                all
              </button>
              {modeData.degrees.map((deg, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setFilterDeg(filterDeg === i ? null : i)}
                  className={`rounded border px-2 py-1 font-mono text-xs transition-colors ${
                    filterDeg === i
                      ? 'border-gray-800 bg-gray-800 text-white dark:border-amber-600 dark:bg-amber-600 dark:text-white'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-gray-500 dark:border-gray-600 dark:bg-gray-950/80 dark:text-gray-300 dark:hover:border-gray-500 dark:hover:bg-gray-900'
                  }`}
                >
                  {deg}
                </button>
              ))}
            </div>
          </div>
        )}

        {modeData && (
          <div>
            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Organize
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setGroupBy('quality')}
                className={`rounded border px-2 py-1 text-xs transition-colors ${
                  groupBy === 'quality'
                    ? 'border-gray-800 bg-gray-800 text-white dark:border-amber-600 dark:bg-amber-600 dark:text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-500 dark:border-gray-600 dark:bg-gray-950/80 dark:text-gray-300 dark:hover:border-gray-500 dark:hover:bg-gray-900'
                }`}
              >
                Chord type
              </button>
              <button
                type="button"
                onClick={() => setGroupBy('degree')}
                className={`rounded border px-2 py-1 text-xs transition-colors ${
                  groupBy === 'degree'
                    ? 'border-gray-800 bg-gray-800 text-white dark:border-amber-600 dark:bg-amber-600 dark:text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-500 dark:border-gray-600 dark:bg-gray-950/80 dark:text-gray-300 dark:hover:border-gray-500 dark:hover:bg-gray-900'
                }`}
              >
                Chord in key
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Max fret spread
          </div>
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
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">frets (max − min)</span>
          </div>
        </div>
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
              const buckets: TriadGridItem[][] = Array.from({ length: 7 }, () => []);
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
                            className="flex min-w-0 w-full max-w-full flex-col items-stretch sm:w-fit sm:min-w-[17rem]"
                          >
                            <ChordDiagram
                              chord={chordForDiagram}
                              hoverMode={modeData}
                              hoverBassDegreeIdx={dIdx}
                            />
                            <div
                              className="mt-1 pl-1 font-mono text-[11px] leading-snug text-gray-600 dark:text-gray-400"
                              title={`${qn} · ${fq} · ${roman} · ${shape.name} · A string ${bassDeg}`}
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
                            </div>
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
                          className="flex min-w-0 w-full max-w-full flex-col items-stretch sm:w-fit sm:min-w-[17rem]"
                        >
                          <div className="inline-block max-w-full min-w-0 self-start">
                            <ChordDiagram
                              chord={chordForDiagram}
                              hoverMode={modeData && filterDeg !== null ? modeData : null}
                              hoverBassDegreeIdx={filterDeg !== null ? filterDeg : null}
                            />
                          </div>
                          {label && modeData && filterDeg !== null && (
                            <div
                              className="mt-1 pl-1 font-mono text-[11px] leading-snug text-gray-600 dark:text-gray-400"
                              title={`${qualityName} · ${formula} · ${label} · ${shape.name} · A string ${modeData.degrees[filterDeg]}`}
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
                            </div>
                          )}
                          {!modeData && (
                            <div
                              className="mt-1 pl-1 font-mono text-[11px] leading-snug text-gray-600 dark:text-gray-400"
                              title={`${qualityName} · ${formula} · ${shape.name}`}
                            >
                              <span className="font-sans font-semibold text-gray-800 dark:text-gray-200">
                                {qualityName}
                              </span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{compactFormula(formula)}</span>
                              <span className="text-gray-400 dark:text-gray-600"> · </span>
                              <span>{shortVoicing(shape.name)}</span>
                              <NoScaleScalesHover shape={shape} qualityName={qualityName} />
                            </div>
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
