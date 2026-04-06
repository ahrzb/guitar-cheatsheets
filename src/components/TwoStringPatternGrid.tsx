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
  sectionHeading?: string | null;
  sectionHeadingId?: string;
  showTitles?: boolean;
};

/**
 * Standard (5st) + G–B warped columns, matching the layout on the pentatonic / diatonic mode pages.
 */
export default function TwoStringPatternGrid({
  patterns,
  stringInterval = 5,
  minFret = -1,
  maxFret = 3,
  warpMinFret = -1,
  warpMaxFret = 4,
  displayRootPitchClass = null,
  sectionHeading = null,
  sectionHeadingId = 'two-string-patterns-heading',
  /** When false, omit the section h3 and the Box 1… row labels (narrower grid). */
  showTitles = true,
}: TwoStringPatternGridProps) {
  const gridCols = showTitles
    ? '[grid-template-columns:auto_minmax(0,1fr)_minmax(0,1fr)]'
    : '[grid-template-columns:minmax(0,1fr)_minmax(0,1fr)]';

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

      <div className="w-full min-w-0 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch]">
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

          {patterns.map((pattern, i) => {
            const warpedPat = warpPattern({
              ...pattern,
              strings: pattern.strings as [string[], string[]],
            });
            return (
            <Fragment key={showTitles ? (pattern.name ?? i) : i}>
              {showTitles && (
                <div className="text-sm font-semibold text-gray-500 self-start pt-3 min-w-0">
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
                />
              </div>
            </Fragment>
            );
          })}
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
          <span className="inline-block w-5 h-5 rounded-full bg-amber-500" /> root (1)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-blue-500" /> 5th
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-purple-500" /> b7
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-green-600" /> b3
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-5 h-5 rounded-full bg-orange-500" /> 4th
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-flex w-5 h-5 rounded-full border-2 border-dashed border-gray-400" /> context note
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-10 h-[2px] bg-red-500" /> G–B warp
        </span>
      </div>
    </div>
  );
}
