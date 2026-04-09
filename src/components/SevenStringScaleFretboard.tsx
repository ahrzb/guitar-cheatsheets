import type { ReactNode } from 'react';
import { DEGREE_HEX } from '../utils/musicDegrees';
import { noteNameForDegree } from '../utils/noteLabel';
import {
  SEVEN_STRING_NAMES_HIGH_TO_LOW,
  SEVEN_STRING_OPEN_PC_HIGH_TO_LOW,
} from '../utils/sevenStringTuning';
import FretboardHorizontalScroll from './FretboardHorizontalScroll';

/**
 * Same idea as TwoStringFretboard: a vertical fret line, then a “cell” where the
 * note sits in the middle — not on the wire.
 *
 * Pocket width matches the old 0–12 neck;boardW grows for 0–24 so cells stay readable.
 */
const SEVEN_REF_POCKETS = 13;
const SEVEN_REF_BOARD_W = 760;

function buildLayout(maxFret: number) {
  const numStrings = 7;
  const nutX = 44;
  const pocketW = SEVEN_REF_BOARD_W / SEVEN_REF_POCKETS;
  const numPockets = maxFret + 1;
  const boardW = pocketW * numPockets;
  const topY = 28;
  const stringGap = 32;
  const ys = Array.from({ length: numStrings }, (_, s) => topY + s * stringGap);

  /** Center of fret pocket f (0 = open, …, maxFret). */
  const cellCenterX = (fret: number) => nutX + (fret + 0.5) * pocketW;

  /** Pocket boundary i = 1..maxFret (wire between pocket i−1 and i). */
  const wireX = (i: number) => nutX + i * pocketW;

  return {
    nutX,
    boardW,
    topY,
    stringGap,
    ys,
    pocketW,
    cellCenterX,
    wireX,
    maxFret,
    numStrings,
  };
}

/**
 * @param {number} tonicPitchClass 0–11 — scale degree 1
 * @param {number[]} intervals semitone offsets from tonic (include 0)
 * @param {Record<number, string>} intervalToDegree maps offset → symbol
 * @param {number[]} [contextIntervals] semitone offsets shown as “context” (not scale), e.g. blue note
 * @param {Record<number, string>} [contextIntervalToDegree] offset → symbol for context dots
 * @param {boolean} showNoteNames show pitch names instead of degree symbols
 */
const CONTEXT_DOT_FILL = '#64748b';
const CONTEXT_DOT_STROKE = '#475569';

type SevenStringScaleFretboardProps = {
  tonicPitchClass: number;
  intervals: number[];
  intervalToDegree: Record<number, string>;
  contextIntervals?: number[];
  contextIntervalToDegree?: Record<number, string>;
  showNoteNames?: boolean;
  maxFret?: number;
  /** Dot to ring during playback: `"${stringIndex}-${fret}"` (see `primaryScaleDotKeyForMidi`). */
  playingDotKey?: string | null;
};

export default function SevenStringScaleFretboard({
  tonicPitchClass,
  intervals,
  intervalToDegree,
  contextIntervals = [],
  contextIntervalToDegree = {} as Record<number, string>,
  showNoteNames = false,
  maxFret = 24,
  playingDotKey = null,
}: SevenStringScaleFretboardProps) {
  const layout = buildLayout(maxFret);
  const {
    nutX,
    boardW,
    ys,
    cellCenterX,
    wireX,
    maxFret: mf,
    numStrings,
  } = layout;
  const intervalSet = new Set(intervals);
  const contextSet = new Set(
    (contextIntervals ?? []).filter((st) => !intervalSet.has(st)),
  );
  const yLast = ys[ys.length - 1] ?? 0;
  const bottomY = yLast + 28;
  const vbW = nutX + boardW + 56;
  const vbH = bottomY + 36;
  const yTop = (ys[0] ?? 0) - 4;
  const yBot = (ys[numStrings - 1] ?? 0) + 4;
  const rightEdgeX = nutX + boardW;

  const degreeOrNote = (degreeSym: string) => {
    if (!showNoteNames) return degreeSym;
    return noteNameForDegree(tonicPitchClass, degreeSym) ?? degreeSym;
  };

  const contextDots: ReactNode[] = [];
  const scaleDots: ReactNode[] = [];

  for (let s = 0; s < numStrings; s++) {
    const openPc = SEVEN_STRING_OPEN_PC_HIGH_TO_LOW[s]!;
    for (let fret = 0; fret <= mf; fret++) {
      const pc = (openPc + fret) % 12;
      const rel = (pc - tonicPitchClass + 12) % 12;
      const cx = cellCenterX(fret);
      const cy = ys[s];
      const key = `${s}-${fret}`;
      const isPlaying = playingDotKey != null && playingDotKey === key;

      if (intervalSet.has(rel)) {
        const degreeSym = intervalToDegree[rel];
        if (!degreeSym) continue;
        const label = degreeOrNote(degreeSym);
        const fill = DEGREE_HEX[degreeSym] ?? '#6b7280';
        scaleDots.push(
          <g key={key}>
            {isPlaying ? (
              <circle
                cx={cx}
                cy={cy}
                r={17}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={3}
                opacity={0.98}
                className="dark:stroke-amber-400"
              />
            ) : null}
            <circle cx={cx} cy={cy} r={13} fill={fill} opacity={0.95} />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              fill="white"
              className="pointer-events-none select-none"
              style={{ fontSize: fret === 0 && label.length > 2 ? 8 : 10, fontWeight: 700 }}
            >
              {label}
            </text>
          </g>,
        );
        continue;
      }

      if (!contextSet.has(rel)) continue;
      const ctxSym = contextIntervalToDegree[rel];
      if (!ctxSym) continue;
      const label = degreeOrNote(ctxSym);
      contextDots.push(
        <g key={`ctx-${key}`}>
          <circle
            cx={cx}
            cy={cy}
            r={13}
            fill={CONTEXT_DOT_FILL}
            stroke={CONTEXT_DOT_STROKE}
            strokeWidth={1}
            opacity={0.95}
          />
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fill="white"
            className="pointer-events-none select-none"
            style={{ fontSize: fret === 0 && label.length > 2 ? 8 : 10, fontWeight: 700 }}
          >
            {label}
          </text>
        </g>,
      );
    }
  }

  /** Wires between fret pockets (not through cell centers). */
  const fretLines = [];
  for (let i = 1; i <= mf; i++) {
    const x = wireX(i);
    fretLines.push(
      <line
        key={i}
        x1={x}
        y1={yTop}
        x2={x}
        y2={yBot}
        className="stroke-stone-500 dark:stroke-stone-600"
        strokeWidth={1.25}
      />,
    );
  }

  const stringLines = ys.map((y) => (
    <line
      key={y}
      x1={nutX - 4}
      y1={y}
      x2={rightEdgeX + 8}
      y2={y}
      className="stroke-stone-300 dark:stroke-stone-600"
      strokeWidth={1.5}
    />
  ));

  const nut = (
    <line
      x1={nutX}
      y1={yTop}
      x2={nutX}
      y2={yBot}
      className="stroke-stone-700 dark:stroke-stone-500"
      strokeWidth={5}
      strokeLinecap="round"
    />
  );

  const trailingEdge = (
    <line
      x1={rightEdgeX}
      y1={yTop}
      x2={rightEdgeX}
      y2={yBot}
      className="stroke-stone-500 dark:stroke-stone-600"
      strokeWidth={1.25}
    />
  );

  return (
    <FretboardHorizontalScroll>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        width={vbW}
        height={vbH}
        preserveAspectRatio="xMidYMid meet"
        className="block shrink-0"
        role="img"
        aria-label="Seven-string fretboard with scale tones"
      >
          <rect
            x={0}
            y={0}
            width={vbW}
            height={vbH}
            className="fill-amber-50 dark:fill-gray-950"
          />
          {stringLines}
          {nut}
          {fretLines}
          {trailingEdge}
          {contextDots}
          {scaleDots}
          {SEVEN_STRING_NAMES_HIGH_TO_LOW.map((name, s) => (
            <text
              key={`lbl-${s}`}
              x={nutX - 10}
              y={ys[s]!}
              textAnchor="end"
              dominantBaseline="central"
              className="fill-stone-500 text-[11px] font-mono font-semibold dark:fill-stone-400"
            >
              {name}
            </text>
          ))}
          {Array.from({ length: mf + 1 }, (_, fret) => (
            <text
              key={`fn-${fret}`}
              x={cellCenterX(fret)}
              y={bottomY - 4}
              textAnchor="middle"
              className="fill-stone-400 text-[10px] font-mono dark:fill-stone-500"
            >
              {fret}
            </text>
          ))}
      </svg>
    </FretboardHorizontalScroll>
  );
}
