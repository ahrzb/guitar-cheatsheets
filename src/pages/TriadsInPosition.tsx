import ChordDiagram from '../components/ChordDiagram';
import type { FretValue } from '../types/chordDiagram';

// Diatonic triads reachable from each scale degree on the A string.
// Natural minor: i ii° III iv v VI VII
// All MOVABLE shapes — A string at col 0 (centered), nut direction = negative.

const S = [1, 2, 3]; // A · D · G
const C = true;      // centered

// ─── Movable shapes (compact, span ≤ 3 frets) ───────────────────────────────

const GROUPS = [
  {
    aStringDegree: '1',
    chords: [
      { name: 'i',               frets: ['x', 5, 3, 2, 'x', 'x'] as FretValue[], labels: [null, '1', 'b3', '5',  null, null], displayStrings: S, centered: C },
      { name: 'VI (A=3rd)',      frets: ['x', 5, 3, 3, 'x', 'x'] as FretValue[], labels: [null, '1', 'b3', 'b6', null, null], displayStrings: S, centered: C },
      { name: 'iv (A=5th)',      frets: ['x', 5, 5, 3, 'x', 'x'] as FretValue[], labels: [null, '1', '4',  'b6', null, null], displayStrings: S, centered: C },
      { name: 'i sus2',          frets: ['x', 5, 2, 2, 'x', 'x'] as FretValue[], labels: [null, '1', '2',  '5',  null, null], displayStrings: S, centered: C },
      { name: 'iv sus2 (A=5th)', frets: ['x', 5, 5, 2, 'x', 'x'] as FretValue[], labels: [null, '1', '4',  '5',  null, null], displayStrings: S, centered: C },
      { name: 'iv sus4 (A=5th)', frets: ['x', 5, 5, 5, 'x', 'x'] as FretValue[], labels: [null, '1', '4',  'b7', null, null], displayStrings: S, centered: C },
      { name: 'VI aug (A=3rd)',  frets: ['x', 5, 4, 3, 'x', 'x'] as FretValue[], labels: [null, '1', '3',  'b6', null, null], displayStrings: S, centered: C },
    ],
  },
];


export default function TriadsInPosition() {
  return (
    <div className="w-full min-w-0 max-w-full">
      <h2 className="text-lg font-semibold text-gray-700 mb-1 uppercase tracking-wide">
        Triads in Position — Natural Minor · A · D · G
      </h2>
      <p className="text-xs text-gray-400 mb-8">
        Fix any scale degree on the A string — all diatonic triads reachable from that position.
        A string = fret 0; negative = toward nut.
      </p>

      {/* Movable shapes */}
      <div className="space-y-10 mb-16">
        {GROUPS.map(({ aStringDegree, chords }) => (
          <div key={aStringDegree}>
            <h3 className="text-base font-bold text-gray-900 mb-4">
              A string = <span className="font-mono">{aStringDegree}</span>
            </h3>
            <div className="flex flex-wrap gap-6 sm:gap-x-8 gap-y-8 items-start justify-start">
              {chords.map((chord) => (
                <div
                  key={chord.name}
                  className="flex min-w-0 w-full max-w-full flex-col items-stretch sm:w-fit sm:min-w-[17rem]"
                >
                  <ChordDiagram chord={chord} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
