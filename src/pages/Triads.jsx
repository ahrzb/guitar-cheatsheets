import { useState } from 'react';
import ChordDiagram from '../components/ChordDiagram';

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
  'Major':         { intervals: [0,2,4,5,7,9,11],  degrees: ['1','2','3','4','5','6','7']   },
  'Dorian':        { intervals: [0,2,3,5,7,9,10],  degrees: ['1','2','b3','4','5','6','b7'] },
  'Phrygian':      { intervals: [0,1,3,5,7,8,10],  degrees: ['1','b2','b3','4','5','b6','b7'] },
  'Lydian':        { intervals: [0,2,4,6,7,9,11],  degrees: ['1','2','3','#4','5','6','7']  },
  'Mixolydian':    { intervals: [0,2,4,5,7,9,10],  degrees: ['1','2','3','4','5','6','b7']  },
  'Locrian':       { intervals: [0,1,3,5,6,8,10],  degrees: ['1','b2','b3','4','b5','b6','b7'] },
};

// Semitone intervals above chord root for each degree label
const LABEL_ST = {
  '1':0, 'b2':1, '2':2, 'b3':3, '3':4, '4':5,
  'b5':6, '5':7, '#5':8, 'b6':8, '6':9, 'b7':10, '7':11,
};

const ROMAN = ['I','II','III','IV','V','VI','VII'];

function makeRoman(degIdx, quality) {
  const r = ROMAN[degIdx];
  switch (quality) {
    case 'Major':       return r;
    case 'Minor':       return r.toLowerCase();
    case 'Diminished':  return r.toLowerCase() + '°';
    case 'Augmented':   return r + '+';
    case 'Sus2':        return r + 'sus2';
    case 'Sus4':        return r + 'sus4';
    case 'Dominant 7':  return r + '7';
    default:            return r;
  }
}

// Returns a labels array with scale-degree names instead of chord-relative names
function toScaleLabels(shape, modeData, filterDeg) {
  if (!modeData || filterDeg === null) return shape.labels;
  const aInt     = LABEL_ST[shape.labels[1]];
  const aPitch   = modeData.intervals[filterDeg];
  const rootPitch = (aPitch - aInt + 12) % 12;
  const out = [...shape.labels];
  for (const si of [1, 2, 3]) {
    const lbl = shape.labels[si];
    if (!lbl) continue;
    const notePitch  = (rootPitch + LABEL_ST[lbl]) % 12;
    const degIdx     = modeData.intervals.indexOf(notePitch);
    out[si] = degIdx !== -1 ? modeData.degrees[degIdx] : lbl;
  }
  return out;
}

// Returns [{degreeIdx, roman}] for each scale position where this shape is diatonic
function getDiatonicMatches(shape, qualityName, modeIntervals) {
  const aInt  = LABEL_ST[shape.labels[1]];          // A string's interval above chord root
  const notes = [1, 2, 3].map(i => LABEL_ST[shape.labels[i]]); // all chord intervals above root

  const matches = [];
  for (let di = 0; di < 7; di++) {
    const aPitch   = modeIntervals[di];
    const rootPitch = (aPitch - aInt + 12) % 12;

    const rootIdx = modeIntervals.indexOf(rootPitch);
    if (rootIdx === -1) continue;

    if (!notes.every(ci => modeIntervals.includes((rootPitch + ci) % 12))) continue;

    matches.push({ degreeIdx: di, roman: makeRoman(rootIdx, qualityName) });
  }
  return matches;
}

// ── Chord data ─────────────────────────────────────────────────────────────────

const QUALITIES = [
  {
    name: 'Major',
    formula: '1 · 3 · 5',
    shapes: [
      { name: 'Root pos.', frets: ['x', 4, 3, 1, 'x', 'x'], labels: [null, '1', '3',  '5',  null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 3, 1, 1, 'x', 'x'], labels: [null, '3', '5',  '1',  null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 2, 2, 1, 'x', 'x'], labels: [null, '5', '1',  '3',  null, null], displayStrings: S, centered: true },
    ],
  },
  {
    name: 'Minor',
    formula: '1 · b3 · 5',
    shapes: [
      { name: 'Root pos.', frets: ['x', 4, 2, 1, 'x', 'x'], labels: [null, '1',  'b3', '5',  null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 2, 1, 1, 'x', 'x'], labels: [null, 'b3', '5',  '1',  null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 3, 3, 1, 'x', 'x'], labels: [null, '5',  '1',  'b3', null, null], displayStrings: S, centered: true },
    ],
  },
  {
    name: 'Diminished',
    formula: '1 · b3 · b5',
    shapes: [
      { name: 'Root pos.', frets: ['x', 5, 3, 1, 'x', 'x'], labels: [null, '1',  'b3', 'b5', null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 3, 1, 2, 'x', 'x'], labels: [null, 'b3', 'b5', '1',  null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 2, 3, 1, 'x', 'x'], labels: [null, 'b5', '1',  'b3', null, null], displayStrings: S, centered: true },
    ],
  },
  {
    name: 'Augmented',
    formula: '1 · 3 · #5',
    shapes: [
      { name: 'Root pos.', frets: ['x', 5, 4, 3, 'x', 'x'], labels: [null, '1', '3',  '#5', null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 4, 3, 2, 'x', 'x'], labels: [null, '3', '#5', '1',  null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 3, 2, 1, 'x', 'x'], labels: [null, '#5','1',  '3',  null, null], displayStrings: S, centered: true },
    ],
  },
  {
    name: 'Sus2',
    formula: '1 · 2 · 5',
    shapes: [
      { name: 'Root pos.', frets: ['x', 5, 2, 2, 'x', 'x'], labels: [null, '1', '2', '5', null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 5, 7, 7, 'x', 'x'], labels: [null, '2', '5', '1', null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 5, 2, 7, 'x', 'x'], labels: [null, '5', '2', '1', null, null], displayStrings: S, centered: true },
    ],
  },
  {
    name: 'Dominant 7',
    formula: '1 · 3 · b7',
    shapes: [
      { name: 'Root pos.', frets: ['x', 5, 4, 5,  'x', 'x'], labels: [null, '1',  '3',  'b7', null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 5, 10, 7, 'x', 'x'], labels: [null, '3',  'b7', '1',  null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 5, 4, 7,  'x', 'x'], labels: [null, 'b7', '3',  '1',  null, null], displayStrings: S, centered: true },
    ],
  },
  {
    name: 'Sus4',
    formula: '1 · 4 · 5',
    shapes: [
      { name: 'Root pos.', frets: ['x', 5, 5, 2, 'x', 'x'], labels: [null, '1', '4', '5', null, null], displayStrings: S, centered: true },
      { name: '1st inv.',  frets: ['x', 5, 7, 7, 'x', 'x'], labels: [null, '4', '5', '1', null, null], displayStrings: S, centered: true },
      { name: '2nd inv.',  frets: ['x', 5, 5, 7, 'x', 'x'], labels: [null, '5', '4', '1', null, null], displayStrings: S, centered: true },
    ],
  },
];

// ── Component ──────────────────────────────────────────────────────────────────

export default function Triads() {
  const [modeName, setModeName]   = useState('Natural Minor');
  const [filterDeg, setFilterDeg] = useState(null); // 0-6 index into mode degrees

  const modeData = modeName ? MODES[modeName] : null;

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-1 uppercase tracking-wide">
        Triads — A · D · G strings
      </h2>
      <p className="text-xs text-gray-400 mb-6">
        All movable shapes. A string at fret 0; negative = toward nut, positive = toward bridge.
      </p>

      {/* ── Filter bar ── */}
      <div className="mb-8 p-4 bg-gray-50 rounded-lg border border-gray-200 flex flex-wrap gap-6 items-start">

        {/* Mode selector */}
        <div>
          <div className="text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Mode</div>
          <select
            value={modeName}
            onChange={e => { setModeName(e.target.value); setFilterDeg(null); }}
            className="text-sm border border-gray-300 rounded px-2 py-1 bg-white text-gray-700"
          >
            {Object.keys(MODES).map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        {/* Low note filter — only shown when a mode is selected */}
        {modeData && (
          <div>
            <div className="text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Low note (A string)</div>
            <div className="flex gap-1 flex-wrap">
              <button
                onClick={() => setFilterDeg(null)}
                className={`text-xs px-2 py-1 rounded border transition-colors ${
                  filterDeg === null
                    ? 'bg-gray-800 text-white border-gray-800'
                    : 'border-gray-300 text-gray-600 hover:border-gray-500'
                }`}
              >
                all
              </button>
              {modeData.degrees.map((deg, i) => (
                <button
                  key={i}
                  onClick={() => setFilterDeg(filterDeg === i ? null : i)}
                  className={`text-xs px-2 py-1 rounded border font-mono transition-colors ${
                    filterDeg === i
                      ? 'bg-gray-800 text-white border-gray-800'
                      : 'border-gray-300 text-gray-600 hover:border-gray-500'
                  }`}
                >
                  {deg}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Chord groups ── */}
      <div className="space-y-10">
        {QUALITIES.map(({ name: qualityName, formula, shapes }) => {

          // Compute diatonic matches for each shape
          const processed = shapes.map(shape => {
            if (!modeData) return { shape, label: null, show: true };

            const matches = getDiatonicMatches(shape, qualityName, modeData.intervals);

            if (filterDeg !== null) {
              // Degree selected: filter to matching shapes; dots keep chord labels,
              // right column gets scale-degree labels
              const hit = matches.find(m => m.degreeIdx === filterDeg);
              const scaledShape = hit
                ? { ...shape, scaleLabels: toScaleLabels(shape, modeData, filterDeg) }
                : shape;
              return { shape: scaledShape, label: hit?.roman ?? null, show: !!hit };
            }
            // No degree selected: show all shapes, no labels
            return { shape, label: null, show: true };
          });

          const visible = (modeData && filterDeg !== null) ? processed.filter(p => p.show) : processed;
          if (modeData && filterDeg !== null && visible.length === 0) return null;

          return (
            <div key={qualityName}>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-baseline gap-2">
                  <span className="text-base font-bold text-gray-900">{qualityName}</span>
                  <span className="text-gray-400 font-normal normal-case tracking-normal">{formula}</span>
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-6">
                {visible.map(({ shape, label }) => (
                  <div key={shape.name} className="flex flex-col items-start">
                    <ChordDiagram chord={shape} hoverMode={modeData} />
                    {label && (
                      <div className="mt-1 text-xs font-mono font-bold text-indigo-600 pl-1">
                        {label}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
