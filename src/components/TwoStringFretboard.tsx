// TwoStringFretboard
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canPlayGuitarPhrase, playGuitarPhrase } from '../audio/guitarPhrase';
import { useGuitarAudio } from '../audio/useGuitarAudio';
import { DEGREE_COLORS, DEGREE_SEMITONES } from '../utils/musicDegrees';
import { noteNameForDegree } from '../utils/noteLabel';
import type { WarpablePattern } from '../utils/warpPattern';
import { resolveTwoStringPatternPlayback } from '../utils/twoStringPatternPlayback';

type TwoStringPattern = Omit<WarpablePattern, 'strings'> & { strings: string[][]; name?: string };

// ---------------------------------------------------------------------------
// Music theory helpers
// ---------------------------------------------------------------------------

function parseDegree(cell: string | undefined) {
  if (cell == null || cell === '.' || cell === '') return null;
  const isContext = cell.startsWith('[') && cell.endsWith(']');
  const degree = isContext ? cell.slice(1, -1) : cell;
  return { degree, isContext };
}

type ValidationError = { fret: number; message: string };

function validate(strings: string[][], stringInterval: number): ValidationError[] {
  const errors: ValidationError[] = [];
  const row0 = strings[0];
  const row1 = strings[1];
  if (!row0 || !row1) return errors;
  const len = row0.length;
  const expected = ((stringInterval % 12) + 12) % 12;

  for (let i = 0; i < len; i++) {
    const n0 = parseDegree(row0[i] ?? '.');
    const n1 = parseDegree(row1[i] ?? '.');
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

type NoteCellProps = {
  cell: string;
  displayRootPitchClass?: number | null;
  isPlaying?: boolean;
};

function NoteCell({ cell, displayRootPitchClass = null, isPlaying = false }: NoteCellProps) {
  const parsed = parseDegree(cell);

  let inner = null;
  if (parsed) {
    const { degree, isContext } = parsed;
    const colorClass = DEGREE_COLORS[degree as keyof typeof DEGREE_COLORS] ?? 'bg-gray-400 text-white';
    const note =
      displayRootPitchClass != null ? noteNameForDegree(displayRootPitchClass, degree) : null;
    const mainLabel = note ?? degree;
    const titleHint =
      displayRootPitchClass != null && note
        ? `${degree} → ${note}`
        : isContext
          ? 'context note (outside pattern)'
          : undefined;

    const ring = isPlaying
      ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-amber-100 dark:ring-amber-400 dark:ring-offset-gray-900'
      : '';

    inner = isContext ? (
      <span
        className={`relative z-10 flex min-h-[2.25rem] h-9 min-w-[2.25rem] items-center justify-center rounded-full border-2 border-dashed px-0.5 text-[0.65rem] font-semibold border-gray-400 text-gray-400 ${ring}`}
        title={titleHint ?? 'context note (outside pattern)'}
      >
        {mainLabel}
      </span>
    ) : (
      <span
        className={`relative z-10 flex min-h-[2.25rem] h-9 min-w-[2.25rem] items-center justify-center rounded-full px-0.5 text-[0.65rem] font-bold ${colorClass} ${ring}`}
        title={titleHint}
      >
        {mainLabel}
      </span>
    );
  }

  return (
    <div className="relative flex min-h-[3.5rem] h-14 w-full min-w-0 items-center justify-center">
      <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-gray-400 dark:bg-gray-600" />
      {inner}
    </div>
  );
}

function FretDivider() {
  return <div className="w-[2px] self-stretch bg-gray-500 dark:bg-gray-600" />;
}

const PATTERN_PLAY_BPM = 88;
const PATTERN_PLAY_NOTE_BEATS = 0.45;
const PATTERN_PLAY_GAP_BEATS = 0.06;

type TwoStringFretboardPatternBlockProps = {
  pattern: TwoStringPattern;
  stringInterval: number;
  showValidation: boolean;
  minFret: number | null;
  maxFret: number | null;
  displayRootPitchClass: number | null | undefined;
  playTonicPitchClass: number | undefined;
};

function TwoStringFretboardPatternBlock({
  pattern,
  stringInterval,
  showValidation,
  minFret,
  maxFret,
  displayRootPitchClass,
  playTonicPitchClass,
}: TwoStringFretboardPatternBlockProps) {
  const { ready: guitarReady } = useGuitarAudio();
  const [playingPatternCellKey, setPlayingPatternCellKey] = useState<string | null>(null);
  const patternPlaybackGenRef = useRef(0);
  const cancelPatternPhraseRef = useRef<(() => void) | null>(null);

  const { name, strings: strRaw, showWarp = false,
    minFret: patMinFret = minFret,
    maxFret: patMaxFret = maxFret,
  } = pattern;
  const strings = strRaw;
  const row0 = strings[0];
  const row1 = strings[1];
  if (!row0 || !row1) return null;

  const errors = showValidation ? validate(strings, stringInterval) : [];

  const zeroIndex = row0.findIndex((_, i) =>
    [0, 1].some((si) => {
      const c = strings[si]?.[i];
      return c && c !== '.';
    }) &&
    [0, 1].every((si) => {
      const c = strings[si]?.[i];
      return !(c?.startsWith('[') && c?.endsWith(']'));
    }),
  );

  const patternByFret: Record<number, number> = {};
  row0.forEach((_: string, fi: number) => {
    patternByFret[fi - zeroIndex] = fi;
  });

  const patternMin = -zeroIndex;
  const patternMax = row0.length - 1 - zeroIndex;
  const visMin = patMinFret !== null ? patMinFret : patternMin;
  const visMax = patMaxFret !== null ? patMaxFret : patternMax;
  const visRange = Array.from({ length: visMax - visMin + 1 }, (_, i) => visMin + i);

  const fretLabel = (fret: number) => {
    if (fret === 0) return '0';
    return fret > 0 ? `+${fret}` : `${fret}`;
  };

  const stringsTuple = useMemo(() => [row0, row1] as [string[], string[]], [row0, row1]);

  const resolvedPatternPlayback = useMemo(() => {
    if (playTonicPitchClass === undefined) return null;
    return resolveTwoStringPatternPlayback(
      stringsTuple,
      stringInterval,
      playTonicPitchClass,
      patMinFret,
      patMaxFret,
    );
  }, [stringsTuple, stringInterval, playTonicPitchClass, patMinFret, patMaxFret]);

  const arpeggioMidis = resolvedPatternPlayback?.midis ?? null;
  const arpeggioStepKeys = useMemo(
    () => resolvedPatternPlayback?.steps.map((st) => `${st.fret}-${st.stringIdx}`) ?? null,
    [resolvedPatternPlayback],
  );

  const arpeggioSequence = useMemo(
    () =>
      arpeggioMidis == null
        ? null
        : arpeggioMidis.map((midi) => ({ midi, beats: PATTERN_PLAY_NOTE_BEATS })),
    [arpeggioMidis],
  );

  const canPlayPattern =
    playTonicPitchClass !== undefined &&
    guitarReady &&
    arpeggioSequence != null &&
    canPlayGuitarPhrase(arpeggioSequence);

  const playPattern = useCallback(() => {
    if (arpeggioSequence == null || !guitarReady || !canPlayGuitarPhrase(arpeggioSequence)) return;
    cancelPatternPhraseRef.current?.();
    cancelPatternPhraseRef.current = null;
    const gen = ++patternPlaybackGenRef.current;
    setPlayingPatternCellKey(null);
    const cancel = playGuitarPhrase({
      bpm: PATTERN_PLAY_BPM,
      sequence: arpeggioSequence,
      gapBeats: PATTERN_PLAY_GAP_BEATS,
      highlight: {
        onAttack: ({ soundIndex }) => {
          if (patternPlaybackGenRef.current !== gen) return;
          setPlayingPatternCellKey(arpeggioStepKeys?.[soundIndex] ?? null);
        },
        onRelease: () => {
          if (patternPlaybackGenRef.current !== gen) return;
          setPlayingPatternCellKey(null);
        },
      },
    });
    cancelPatternPhraseRef.current = cancel;
  }, [arpeggioSequence, arpeggioStepKeys, guitarReady]);

  useEffect(() => {
    return () => {
      patternPlaybackGenRef.current += 1;
      cancelPatternPhraseRef.current?.();
      cancelPatternPhraseRef.current = null;
    };
  }, []);

  const cellIsPlaying = (fret: number, si: 0 | 1): boolean =>
    playingPatternCellKey != null && playingPatternCellKey === `${fret}-${si}`;

  const playLabel =
    playTonicPitchClass === undefined
      ? undefined
      : !guitarReady
        ? 'Enable guitar audio in the sidebar first'
        : arpeggioSequence == null
          ? 'Could not map this pattern to the neck for the current key'
          : 'Play pattern: bottom string left to right, then top string left to right';

  return (
    <div className="w-full min-w-0">
      {name ? (
        <h3 className="mb-2 text-base font-semibold text-gray-700 dark:text-gray-200">{name}</h3>
      ) : null}

      <div className="flex w-full min-w-0 flex-col overflow-hidden rounded border border-gray-400 bg-amber-50 dark:border-gray-600 dark:bg-gray-900/80">
        <div className="flex w-full min-w-0">
          <div className="flex shrink-0 flex-col border-r border-gray-500 dark:border-gray-600">
            {[0, 1].map((si) => (
              <div
                key={si}
                className={`flex h-14 w-8 items-center justify-center font-mono text-xs text-gray-400 dark:text-gray-500
                      ${si === 0 ? `border-b ${showWarp ? 'border-red-500 border-b-2 dark:border-red-400' : 'border-gray-400 dark:border-gray-600'}` : ''}`}
              >
                {si + 1}
              </div>
            ))}
          </div>

          {visRange.map((fret) => {
            const fi = patternByFret[fret];
            return (
              <div key={fret} className="flex min-w-0 flex-1 items-stretch">
                <FretDivider />
                <div className="flex min-w-0 flex-1 flex-col">
                  <NoteCell
                    cell={fi !== undefined ? (row0[fi] ?? '.') : '.'}
                    displayRootPitchClass={displayRootPitchClass}
                    isPlaying={cellIsPlaying(fret, 0)}
                  />
                  <div
                    className={`h-[2px] ${showWarp ? 'bg-red-500 dark:bg-red-400' : 'bg-gray-400 dark:bg-gray-600'}`}
                  />
                  <NoteCell
                    cell={fi !== undefined ? (row1[fi] ?? '.') : '.'}
                    displayRootPitchClass={displayRootPitchClass}
                    isPlaying={cellIsPlaying(fret, 1)}
                  />
                </div>
              </div>
            );
          })}

          <FretDivider />
        </div>

        <div className="flex w-full min-w-0 border-t border-gray-300 bg-amber-100 dark:border-gray-600 dark:bg-gray-800/90">
          <div className="flex w-8 shrink-0 items-center justify-center">
            {playTonicPitchClass !== undefined && (
              <button
                type="button"
                disabled={!canPlayPattern}
                onClick={playPattern}
                aria-label={playLabel ?? 'Play two-string pattern'}
                title={playLabel}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-amber-200/80 hover:text-gray-800 disabled:opacity-35 dark:text-gray-400 dark:hover:bg-gray-700/80 dark:hover:text-stone-100"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  <path d="M6.3 4.2c0-.8.9-1.3 1.6-.9l9.2 5.8c.7.4.7 1.4 0 1.8l-9.2 5.8c-.7.4-1.6-.1-1.6-.9V4.2z" />
                </svg>
              </button>
            )}
          </div>
          {visRange.map((fret) => (
            <div key={fret} className="flex min-w-0 flex-1 items-stretch">
              <FretDivider />
              <div className="flex min-w-0 flex-1 items-center justify-center px-0.5 py-1 text-center font-mono text-xs text-gray-400 dark:text-gray-500">
                {fretLabel(fret)}
              </div>
            </div>
          ))}
          <FretDivider />
        </div>
      </div>

      {showValidation && errors.length > 0 && (
        <div className="mt-2 space-y-1">
          {errors.map((e, i) => (
            <p key={i} className="flex items-center gap-1 text-xs text-red-500 dark:text-red-400">
              <span>⚠</span> {e.message}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

type TwoStringFretboardProps = {
  patterns: TwoStringPattern[];
  stringInterval?: number;
  showValidation?: boolean;
  showLegend?: boolean;
  minFret?: number | null;
  maxFret?: number | null;
  /** When set (0–11), cells show pitch names for that tonic; otherwise scale degrees. */
  displayRootPitchClass?: number | null;
  /** When set, bottom-left play control arpeggiates the diagram in the current key. */
  playTonicPitchClass?: number;
};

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
  displayRootPitchClass = null,
  playTonicPitchClass,
}: TwoStringFretboardProps) {
  return (
    <div className="w-full min-w-0 space-y-10">
      {patterns.map((pattern: TwoStringPattern, pi: number) => (
        <TwoStringFretboardPatternBlock
          key={pattern.name ? `${pattern.name}-${pi}` : pi}
          pattern={pattern}
          stringInterval={stringInterval}
          showValidation={showValidation}
          minFret={minFret}
          maxFret={maxFret}
          displayRootPitchClass={displayRootPitchClass}
          playTonicPitchClass={playTonicPitchClass}
        />
      ))}

      {/* Legend */}
      {showLegend && <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span className="font-semibold text-gray-600 dark:text-gray-300">Legend:</span>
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
