// TwoStringFretboard.jsx
// Visualizes scale patterns across two guitar strings.
//
// Pattern format:
//   { name, strings: [string0[], string1[]], strikeFrets?: number[] }
//
// Each cell is one of:
//   "."      – no note (string passes through)
//   "1"      – scale degree (root, b3, 5, b7, etc.)
//   "[b5]"   – context note (outside pattern, shown faded/outlined)
//
// string[0] = higher-pitched string (drawn on top)
// string[1] = lower-pitched string (drawn on bottom)
// Validation: at each fret, semitone(string[0]) - semitone(string[1]) ≡ stringInterval (mod 12)

import { DEGREE_COLORS, DEGREE_SEMITONES } from '../utils/musicDegrees';
import { noteNameForDegree } from '../utils/noteLabel';

// ---------------------------------------------------------------------------
// Music theory helpers
// ---------------------------------------------------------------------------

function parseDegree(cell) {
  if (!cell || cell === '.') return null;
  const isContext = cell.startsWith('[') && cell.endsWith(']');
  const degree = isContext ? cell.slice(1, -1) : cell;
  return { degree, isContext };
}

function validate(strings, stringInterval) {
  const errors = [];
  const len = strings[0].length;
  const expected = ((stringInterval % 12) + 12) % 12;

  for (let i = 0; i < len; i++) {
    const n0 = parseDegree(strings[0][i]);
    const n1 = parseDegree(strings[1][i]);
    if (!n0 || !n1) continue;

    const s0 = DEGREE_SEMITONES[n0.degree];
    const s1 = DEGREE_SEMITONES[n1.degree];

    if (s0 === undefined) {
      errors.push({ fret: i, message: `Fret ${i + 1}: unknown degree "${n0.degree}" on string 1` });
      continue;
    }
    if (s1 === undefined) {
      errors.push({ fret: i, message: `Fret ${i + 1}: unknown degree "${n1.degree}" on string 2` });
      continue;
    }

    // string[0] is higher-pitched → its semitone should be stringInterval above string[1]
    const interval = ((s0 - s1) % 12 + 12) % 12;
    if (interval !== expected) {
      errors.push({
        fret: i,
        message: `Fret ${i + 1}: interval between "${n0.degree}" and "${n1.degree}" is ${interval} st, expected ${expected} st`,
      });
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function NoteCell({ cell, displayRootPitchClass = null }) {
  const parsed = parseDegree(cell);

  let inner = null;
  if (parsed) {
    const { degree, isContext } = parsed;
    const colorClass = DEGREE_COLORS[degree] ?? 'bg-gray-400 text-white';
    const note =
      displayRootPitchClass != null ? noteNameForDegree(displayRootPitchClass, degree) : null;
    const mainLabel = note ?? degree;
    const titleHint =
      displayRootPitchClass != null && note
        ? `${degree} → ${note}`
        : isContext
          ? 'context note (outside pattern)'
          : undefined;

    inner = isContext ? (
      <span
        className="relative z-10 flex items-center justify-center min-w-[2.25rem] h-9 px-0.5 rounded-full border-2 border-dashed text-[0.65rem] font-semibold border-gray-400 text-gray-400"
        title={titleHint ?? 'context note (outside pattern)'}
      >
        {mainLabel}
      </span>
    ) : (
      <span
        className={`relative z-10 flex items-center justify-center min-w-[2.25rem] h-9 px-0.5 rounded-full text-[0.65rem] font-bold ${colorClass}`}
        title={titleHint}
      >
        {mainLabel}
      </span>
    );
  }

  return (
    <div className="relative flex min-h-[3.5rem] h-14 w-full min-w-0 items-center justify-center">
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-gray-400" />
      {inner}
    </div>
  );
}

function FretDivider() {
  return <div className="w-[2px] self-stretch bg-gray-500" />;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * TwoStringFretboard
 *
 * @param {Object[]} patterns
 * @param {number}   [stringInterval=5]  Semitones between the two strings
 * @param {boolean}  [showValidation=true]
 */
export default function TwoStringFretboard({
  patterns,
  stringInterval = 5,
  showValidation = true,
  showLegend = true,
  minFret = null,
  maxFret = null,
  /** When set (0–11), cells show pitch names for that tonic; otherwise scale degrees. */
  displayRootPitchClass = null,
}) {
  return (
    <div className="w-full min-w-0 space-y-10">
      {patterns.map((pattern, pi) => {
        const { name, strings, showWarp = false,
          minFret: patMinFret = minFret,
          maxFret: patMaxFret = maxFret,
        } = pattern;
        const errors = showValidation ? validate(strings, stringInterval) : [];

        // Zero-anchor: first column with at least one real note and no context notes
        const zeroIndex = strings[0].findIndex((_, i) =>
          [0, 1].some(si => strings[si][i] && strings[si][i] !== '.') &&
          [0, 1].every(si => !(strings[si][i]?.startsWith('[') && strings[si][i]?.endsWith(']')))
        );

        // Build a map from absolute fret number → pattern column index
        // Pattern column fi has absolute fret = fi - zeroIndex
        const patternByFret = {};
        strings[0].forEach((_, fi) => {
          patternByFret[fi - zeroIndex] = fi;
        });

        // Visible fret range
        const patternMin = -zeroIndex;
        const patternMax = strings[0].length - 1 - zeroIndex;
        const visMin = patMinFret !== null ? patMinFret : patternMin;
        const visMax = patMaxFret !== null ? patMaxFret : patternMax;
        const visRange = Array.from({ length: visMax - visMin + 1 }, (_, i) => visMin + i);


        const fretLabel = (fret) => {
          if (fret === 0) return '0';
          return fret > 0 ? `+${fret}` : `${fret}`;
        };

        return (
          <div key={pi} className="w-full min-w-0">
            {name ? (
              <h3 className="text-base font-semibold text-gray-700 mb-2">{name}</h3>
            ) : null}

            {/* Fretboard — width matches grid cell (flex-1 columns share space evenly) */}
            <div className="flex w-full min-w-0 flex-col border border-gray-400 rounded overflow-hidden bg-amber-50">
              <div className="flex w-full min-w-0">
                {/* String labels */}
                <div className="flex shrink-0 flex-col border-r border-gray-500">
                  {[0, 1].map(si => (
                    <div key={si} className={`flex h-14 w-8 items-center justify-center font-mono text-xs text-gray-400
                      ${si === 0 ? `border-b ${showWarp ? 'border-red-500 border-b-2' : 'border-gray-400'}` : ''}`}>
                      {si + 1}
                    </div>
                  ))}
                </div>

                {/* Fret columns */}
                {visRange.map((fret) => {
                  const fi = patternByFret[fret];
                  return (
                    <div key={fret} className="flex min-w-0 flex-1 items-stretch">
                      <FretDivider />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <NoteCell
                          cell={fi !== undefined ? strings[0][fi] : '.'}
                          displayRootPitchClass={displayRootPitchClass}
                        />
                        <div className={`h-[2px] ${showWarp ? 'bg-red-500' : 'bg-gray-400'}`} />
                        <NoteCell
                          cell={fi !== undefined ? strings[1][fi] : '.'}
                          displayRootPitchClass={displayRootPitchClass}
                        />
                      </div>
                    </div>
                  );
                })}

                <FretDivider />
              </div>

              {/* Fret numbers row */}
              <div className="flex w-full min-w-0 border-t border-gray-300 bg-amber-100">
                <div className="w-8 shrink-0" />
                {visRange.map((fret) => (
                  <div key={fret} className="flex min-w-0 flex-1 items-stretch">
                    <FretDivider />
                    <div className="flex min-w-0 flex-1 items-center justify-center px-0.5 py-1 text-center font-mono text-xs text-gray-400">
                      {fretLabel(fret)}
                    </div>
                  </div>
                ))}
                <FretDivider />
              </div>
            </div>

            {/* Validation errors */}
            {showValidation && errors.length > 0 && (
              <div className="mt-2 space-y-1">
                {errors.map((e, i) => (
                  <p key={i} className="text-xs text-red-500 flex items-center gap-1">
                    <span>⚠</span> {e.message}
                  </p>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Legend */}
      {showLegend && <div className="flex flex-wrap gap-2 mt-4 text-xs text-gray-500 items-center">
        <span className="font-semibold text-gray-600">Legend:</span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-amber-500" />
          root (1)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-blue-500" />
          5th
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-purple-500" />
          b7
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-green-600" />
          b3
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-flex w-5 h-5 rounded-full border-2 border-dashed border-gray-400" />
          context note
        </span>
      </div>}
    </div>
  );
}
