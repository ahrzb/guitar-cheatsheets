import { Fragment } from 'react';
import TwoStringFretboard from './TwoStringFretboard';
import { warpPattern } from '../utils/warpPattern';

/**
 * ScalePage
 *
 * Renders a two-column grid: standard patterns on the left, G-B warped on the right.
 *
 * @param {string}   title
 * @param {Object[]} patterns           — array of { name, strings[] } pattern objects
 * @param {number}   [stringInterval=5] — semitones between strings for standard column
 * @param {number}   [minFret=-1]       — leftmost fret shown in standard column
 * @param {number}   [maxFret=3]        — rightmost fret shown in standard column
 * @param {number}   [warpMinFret=-1]   — leftmost fret shown in warp column
 * @param {number}   [warpMaxFret=4]    — rightmost fret shown in warp column
 */
export default function ScalePage({
  title,
  patterns,
  stringInterval = 5,
  minFret = -1,
  maxFret = 3,
  warpMinFret = -1,
  warpMaxFret = 4,
}) {
  const warped = patterns.map(warpPattern);

  return (
    <div className="w-full min-w-0 max-w-full">
      <h2 className="text-lg font-semibold text-gray-700 mb-6 uppercase tracking-wide">
        {title}
      </h2>

      <div className="w-full min-w-0 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch]">
        <div
          className="grid gap-x-4 md:gap-x-8 gap-y-6 items-start w-full min-w-[min(100%,34rem)] md:min-w-0
            [grid-template-columns:auto_minmax(0,1fr)_minmax(0,1fr)]"
        >
          <div />
          <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide min-w-0">
            Standard ({stringInterval}st)
          </div>
          <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide min-w-0">
            G–B Warp (4st)
          </div>

          {patterns.map((pattern, i) => (
            <Fragment key={pattern.name ?? i}>
              <div className="text-sm font-semibold text-gray-500 self-start pt-3 min-w-0">
                {pattern.name}
              </div>
              <div className="min-w-0">
                <TwoStringFretboard
                  patterns={[{ ...pattern, name: '' }]}
                  stringInterval={stringInterval}
                  minFret={minFret}
                  maxFret={maxFret}
                  showLegend={false}
                />
              </div>
              <div className="min-w-0">
                <TwoStringFretboard
                  patterns={[{ ...warped[i], name: '' }]}
                  stringInterval={4}
                  minFret={warpMinFret}
                  maxFret={warpMaxFret}
                  showValidation={false}
                  showLegend={false}
                />
              </div>
            </Fragment>
          ))}
        </div>
      </div>

      {/* Shared legend */}
      <div className="flex flex-wrap gap-2 mt-6 text-xs text-gray-500 items-center">
        <span className="font-semibold text-gray-600">Legend:</span>
        <span className="flex items-center gap-1"><span className="inline-block w-5 h-5 rounded-full bg-amber-500" /> root (1)</span>
        <span className="flex items-center gap-1"><span className="inline-block w-5 h-5 rounded-full bg-blue-500" /> 5th</span>
        <span className="flex items-center gap-1"><span className="inline-block w-5 h-5 rounded-full bg-purple-500" /> b7</span>
        <span className="flex items-center gap-1"><span className="inline-block w-5 h-5 rounded-full bg-green-600" /> b3</span>
        <span className="flex items-center gap-1"><span className="inline-block w-5 h-5 rounded-full bg-orange-500" /> 4th</span>
        <span className="flex items-center gap-1"><span className="inline-flex w-5 h-5 rounded-full border-2 border-dashed border-gray-400" /> context note</span>
        <span className="flex items-center gap-1"><span className="inline-block w-10 h-[2px] bg-red-500" /> G–B warp</span>
      </div>
    </div>
  );
}
