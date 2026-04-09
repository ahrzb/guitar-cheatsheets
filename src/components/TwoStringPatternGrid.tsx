import { Fragment } from 'react';
import TwoStringFretboard from './TwoStringFretboard';
import { warpPattern } from '../utils/warpPattern';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import type { TwoStringPattern } from '../utils/scalePatternRelabel';

type TwoStringPatternGridProps = {
  patterns: TwoStringPattern[];
  stringInterval?: number;
  minFret?: number;
  maxFret?: number;
  warpMinFret?: number;
  warpMaxFret?: number;
  displayRootPitchClass?: number | null | undefined;
  /** Scale root (0–11) for bottom-left play controls on each 2-string diagram. */
  playTonicPitchClass?: number;
  sectionHeading?: string | null;
  sectionHeadingId?: string;
  /** When false, omit the section h3 and the Box 1… row labels (narrower grid). */
  showTitles?: boolean;
};

/**
 * Standard (5st) + G–B warped columns on md+; stacked Standard → Warp per pattern on small screens.
 */
export default function TwoStringPatternGrid({
  patterns,
  stringInterval = 5,
  minFret = -1,
  maxFret = 3,
  warpMinFret = -1,
  warpMaxFret = 4,
  displayRootPitchClass = null,
  playTonicPitchClass,
  sectionHeading = null,
  sectionHeadingId = 'two-string-patterns-heading',
  showTitles = true,
}: TwoStringPatternGridProps) {
  const gridCols = showTitles
    ? '[grid-template-columns:auto_minmax(0,1fr)_minmax(0,1fr)]'
    : '[grid-template-columns:minmax(0,1fr)_minmax(0,1fr)]';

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

      {/* Small screens: interleave standard then warp per pattern */}
      <div className="flex flex-col gap-10 md:hidden">
        {warpedPairs.map(({ pattern, warpedPat }, i) => (
          <div key={showTitles ? (pattern.name ?? i) : i} className="flex min-w-0 flex-col gap-5">
            {showTitles && (
              <div className="text-sm font-semibold text-gray-600 dark:text-gray-300">{pattern.name}</div>
            )}
            <div className="min-w-0">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Standard ({stringInterval}st)
              </div>
              <TwoStringFretboard
                patterns={[{ ...pattern, name: '' }]}
                stringInterval={stringInterval}
                minFret={minFret}
                maxFret={maxFret}
                showLegend={false}
                displayRootPitchClass={displayRootPitchClass ?? undefined}
                playTonicPitchClass={playTonicPitchClass}
              />
            </div>
            <div className="min-w-0">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                G–B Warp (4st)
              </div>
              <TwoStringFretboard
                patterns={[{ ...warpedPat, name: '' }]}
                stringInterval={4}
                minFret={warpMinFret}
                maxFret={warpMaxFret}
                showValidation={false}
                showLegend={false}
                displayRootPitchClass={displayRootPitchClass ?? undefined}
                playTonicPitchClass={playTonicPitchClass}
              />
            </div>
          </div>
        ))}
      </div>

      {/* md+: side-by-side columns */}
      <div className="hidden w-full min-w-0 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] md:block">
        <div
          className={`grid w-full max-w-full gap-x-4 gap-y-6 items-start md:gap-x-8 ${gridCols}`}
        >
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
                <TwoStringFretboard
                  patterns={[{ ...pattern, name: '' }]}
                  stringInterval={stringInterval}
                  minFret={minFret}
                  maxFret={maxFret}
                  showLegend={false}
                  displayRootPitchClass={displayRootPitchClass ?? undefined}
                  playTonicPitchClass={playTonicPitchClass}
                />
              </div>
              <div className="min-w-0 w-full">
                <TwoStringFretboard
                  patterns={[{ ...warpedPat, name: '' }]}
                  stringInterval={4}
                  minFret={warpMinFret}
                  maxFret={warpMaxFret}
                  showValidation={false}
                  showLegend={false}
                  displayRootPitchClass={displayRootPitchClass ?? undefined}
                  playTonicPitchClass={playTonicPitchClass}
                />
              </div>
            </Fragment>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span className="font-semibold text-gray-600 dark:text-gray-300">Legend:</span>
        {displayRootPitchClass != null && (
          <span className="mb-1 w-full basis-full text-gray-400 sm:mb-0 sm:w-auto sm:basis-auto dark:text-gray-500">
            2-string boxes: note names use tonic {PITCH_CLASS_NAMES[displayRootPitchClass]} · hover for degree
          </span>
        )}
        <span className="flex items-center gap-1">
          <span className="inline-block h-5 w-5 rounded-full bg-amber-500" /> root (1)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-5 w-5 rounded-full bg-blue-500" /> 5th
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-5 w-5 rounded-full bg-purple-500" /> b7
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-5 w-5 rounded-full bg-green-600" /> b3
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-5 w-5 rounded-full bg-orange-500" /> 4th
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-flex h-5 w-5 rounded-full border-2 border-dashed border-gray-400" /> context note
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-[2px] w-10 bg-red-500" /> G–B warp
        </span>
      </div>
    </div>
  );
}
