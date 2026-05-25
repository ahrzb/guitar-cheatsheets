/**
 * TwoStringPatternFretboard
 *
 * Renders two-string scale-pattern boxes using Fretboard.
 * Each pattern is shown twice: standard tuning (5st string interval) and
 * the G–B warp variant (4st interval), side by side.
 *
 * Playback order: lower string left→right first, then upper string left→right.
 */

import { Fragment } from 'react';
import { Fretboard, Note as FretboardNote, String as FretboardString } from './Fretboard';
import { warpPattern } from '../utils/warpPattern';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import {
  resolveTwoStringPatternPlayback,
  parseTwoStringPatternCell,
} from '../utils/twoStringPatternPlayback';
import type { TwoStringPattern } from '../utils/scalePatternRelabel';

// ─── PatternFretboard ─────────────────────────────────────────────────────────

type PatternFretboardProps = {
  pattern:         TwoStringPattern;
  stringInterval:  number;
  minFret:         number;
  maxFret:         number;
  tonicPitchClass: number;
  labelKind:       'degrees' | 'notes';
  showWarps?:      boolean;
  fluid?:          boolean;
};

/**
 * Single two-string pattern rendered as a Fretboard diagram.
 *
 * String layout:
 *   tune='1'  — upper (higher-pitched) string  = pattern.strings[0]
 *   tune='2'  — lower (lower-pitched)  string  = pattern.strings[1]
 *
 * Playback: lower string L→R (steps 0…n), then upper string L→R (steps n+1…).
 */
function PatternFretboard({
  pattern,
  stringInterval,
  minFret,
  maxFret,
  tonicPitchClass,
  labelKind,
  showWarps = false,
  fluid = false,
}: PatternFretboardProps) {
  const strings = pattern.strings;
  const row0 = strings[0]; // upper (higher-pitched)
  const row1 = strings[1]; // lower (lower-pitched)
  if (!row0 || !row1) return null;

  // ── Compute fret mapping ─────────────────────────────────────────────────
  // zeroIndex: first array column where at least one row has a sounded (non-context) note.
  const zeroIndex = row0.findIndex(
    (_, i) =>
      [0, 1].some((si) => {
        const c = strings[si]?.[i];
        return c && c !== '.';
      }) &&
      [0, 1].every((si) => {
        const c = strings[si]?.[i];
        return !(c?.startsWith('[') && c?.endsWith(']'));
      }),
  );

  // relative fret → array index
  const patternByFret: Record<number, number> = {};
  row0.forEach((_, fi) => { patternByFret[fi - zeroIndex] = fi; });

  const numFrets = maxFret - minFret + 1;
  const visRange = Array.from({ length: numFrets }, (_, i) => minFret + i);

  // ── Resolve playback ─────────────────────────────────────────────────────
  const resolved = resolveTwoStringPatternPlayback(
    [row0, row1] as [string[], string[]],
    stringInterval,
    tonicPitchClass,
    minFret,
    maxFret,
  );

  // Build play="custom" step indices:
  //   lower string (row1) L→R  → steps 0, 1, 2, …
  //   upper string (row0) L→R  → steps after lower
  let step = 0;
  const lowerSeq = new Map<number, number>(); // relative fret → playSeq
  const upperSeq = new Map<number, number>();

  if (resolved) {
    for (const fret of visRange) {
      const fi = patternByFret[fret];
      const cell = row1[fi ?? -1] ?? '.';
      const p = parseTwoStringPatternCell(cell);
      if (p && !p.isContext) lowerSeq.set(fret, step++);
    }
    for (const fret of visRange) {
      const fi = patternByFret[fret];
      const cell = row0[fi ?? -1] ?? '.';
      const p = parseTwoStringPatternCell(cell);
      if (p && !p.isContext) upperSeq.set(fret, step++);
    }
  }

  // openStringMidis lets Fretboard compute MIDI for playback:
  //   '1' = upper string  openMidi = openLowMidi + stringInterval
  //   '2' = lower string  openMidi = openLowMidi
  // The tune names '1'/'2' are also what users see in the string-label column.
  const openLowMidi = resolved?.openLowMidi ?? 50;
  const openStringMidis = {
    '1': openLowMidi + stringInterval,
    '2': openLowMidi,
  };

  return (
    <Fretboard
      frets="relative"
      fretRef={0}
      lowestFret={minFret}
      numFrets={numFrets}
      openStringMidis={openStringMidis}
      tonic={PITCH_CLASS_NAMES[tonicPitchClass]}
      colorMode="scale"
      labelMode={labelKind === 'notes' ? 'pitch' : 'scale'}
      play="custom"
      showPlayButton
      showWarps={showWarps}
      fluid={fluid}
    >
      {/* Upper string = row0 (higher pitch) = top row */}
      <FretboardString tune="1">
        {visRange.map((fret) => {
          const fi = patternByFret[fret];
          const cell = row0[fi ?? -1] ?? '.';
          const p = parseTwoStringPatternCell(cell);
          if (!p) return null;
          if (p.isContext) {
            return <FretboardNote key={fret} fret={fret} scaleDegree={p.degree} secondary />;
          }
          return <FretboardNote key={fret} fret={fret} scaleDegree={p.degree} playSeq={upperSeq.get(fret)} />;
        })}
      </FretboardString>

      {/* Lower string = row1 (lower pitch) = bottom row */}
      <FretboardString tune="2">
        {visRange.map((fret) => {
          const fi = patternByFret[fret];
          const cell = row1[fi ?? -1] ?? '.';
          const p = parseTwoStringPatternCell(cell);
          if (!p) return null;
          if (p.isContext) {
            return <FretboardNote key={fret} fret={fret} scaleDegree={p.degree} secondary />;
          }
          return <FretboardNote key={fret} fret={fret} scaleDegree={p.degree} playSeq={lowerSeq.get(fret)} />;
        })}
      </FretboardString>
    </Fretboard>
  );
}

// ─── TwoStringPatternFretboard ────────────────────────────────────────────────

type TwoStringPatternFretboardProps = {
  patterns:          TwoStringPattern[];
  stringInterval?:   number;
  minFret?:          number;
  maxFret?:          number;
  warpMinFret?:      number;
  warpMaxFret?:      number;
  tonicPitchClass:   number;
  labelKind:         'degrees' | 'notes';
  sectionHeading?:   string | null;
  sectionHeadingId?: string;
  /** When false, omit the pattern name row labels (narrower grid). */
  showTitles?:       boolean;
  /** When true, each pattern box stretches to fill its grid cell. Defaults to false. */
  fluid?:            boolean;
  /**
   * Maximum width in pixels for each pattern column on desktop (md+).
   * Creates three responsive zones on the two-column grid:
   *   • below natural content width  → individual diagrams scroll
   *   • between natural and maxWidth → columns stretch to fill container
   *   • above 2×maxWidth + gap       → grid stops growing
   * Has no effect on mobile (stacked) layout, where diagrams always fill available width.
   * Has no effect when `fluid` is false.
   */
  maxWidth?:         number;
};

/**
 * Grid of two-string scale-pattern boxes, each shown in standard and G–B warp variants.
 * Responsive: stacked on small screens, two-column grid on md+.
 */
export default function TwoStringPatternFretboard({
  patterns,
  stringInterval   = 5,
  minFret          = -1,
  maxFret          = 3,
  warpMinFret      = -1,
  warpMaxFret      = 4,
  tonicPitchClass,
  labelKind,
  sectionHeading   = null,
  sectionHeadingId = 'two-string-patterns-heading',
  showTitles       = true,
  fluid            = false,
  maxWidth,
}: TwoStringPatternFretboardProps) {
  const gridCols = showTitles
    ? '[grid-template-columns:auto_minmax(0,1fr)_minmax(0,1fr)]'
    : '[grid-template-columns:minmax(0,1fr)_minmax(0,1fr)]';

  // Desktop grid max-width: 2 columns × maxWidth + inter-column gap(s).
  // gap-x-8 (md+) = 32 px. With titles there are 2 gaps; without, 1 gap.
  // The title column width is estimated at ~80 px (auto/fit-content).
  const desktopMaxWidth = fluid && maxWidth != null
    ? showTitles
      ? 80 + 2 * maxWidth + 64   // title(≈80) + 2 cols + 2 gaps(64)
      : 2 * maxWidth + 32         // 2 cols + 1 gap(32)
    : undefined;

  const warpedPairs = patterns.map((pattern) => ({
    pattern,
    warpedPat: warpPattern({
      ...pattern,
      strings: pattern.strings as [string[], string[]],
    }),
  }));

  return (
    <div className="w-full min-w-0">
      {showTitles && sectionHeading && (
        <h3
          id={sectionHeadingId}
          className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
        >
          {sectionHeading}
        </h3>
      )}

      {/* Small screens: standard then warp stacked per pattern */}
      <div className="flex flex-col gap-10 md:hidden">
        {warpedPairs.map(({ pattern, warpedPat }, i) => (
          <div key={showTitles ? (pattern.name ?? i) : i} className="flex min-w-0 flex-col gap-5">
            {showTitles && (
              <div className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                {pattern.name}
              </div>
            )}
            <div className="min-w-0">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Standard ({stringInterval}st)
              </div>
              <PatternFretboard
                pattern={pattern}
                stringInterval={stringInterval}
                minFret={minFret}
                maxFret={maxFret}
                tonicPitchClass={tonicPitchClass}
                labelKind={labelKind}
                fluid={fluid}
              />
            </div>
            <div className="min-w-0">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                G–B Warp (4st)
              </div>
              <PatternFretboard
                pattern={warpedPat}
                stringInterval={4}
                minFret={warpMinFret}
                maxFret={warpMaxFret}
                tonicPitchClass={tonicPitchClass}
                labelKind={labelKind}
                showWarps
                fluid={fluid}
              />
            </div>
          </div>
        ))}
      </div>

      {/* md+: two-column grid.
          maxWidth caps the wrapper so columns stop growing beyond one pattern-width each. */}
      <div
        className="hidden w-full min-w-0 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] md:mx-auto md:block"
        style={desktopMaxWidth != null ? { maxWidth: `${desktopMaxWidth}px` } : undefined}
      >
        <div className={`grid w-full max-w-full items-start gap-x-4 gap-y-6 md:gap-x-8 ${gridCols}`}>
          {showTitles && <div />}
          <div className="min-w-0 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Standard ({stringInterval}st)
          </div>
          <div className="min-w-0 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            G–B Warp (4st)
          </div>

          {warpedPairs.map(({ pattern, warpedPat }, i) => (
            <Fragment key={showTitles ? (pattern.name ?? i) : i}>
              {showTitles && (
                <div className="min-w-0 self-start pt-3 text-sm font-semibold text-gray-500">
                  {pattern.name}
                </div>
              )}
              <div className="min-w-0 w-full">
                <PatternFretboard
                  pattern={pattern}
                  stringInterval={stringInterval}
                  minFret={minFret}
                  maxFret={maxFret}
                  tonicPitchClass={tonicPitchClass}
                  labelKind={labelKind}
                  fluid={fluid}
                />
              </div>
              <div className="min-w-0 w-full">
                <PatternFretboard
                  pattern={warpedPat}
                  stringInterval={4}
                  minFret={warpMinFret}
                  maxFret={warpMaxFret}
                  tonicPitchClass={tonicPitchClass}
                  labelKind={labelKind}
                  showWarps
                  fluid={fluid}
                />
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
