import type { MouseEvent, ReactElement } from 'react';
import { ELECTRIC_GUITAR_HIGH_MIDI, ELECTRIC_GUITAR_LOW_MIDI } from '../audio/electricGuitar';
import { midiToNoteLabel } from '../audio/melodicMotif';
import { degreeHexForMidi } from '../utils/earTrainingDegree';
import {
  DICTATION_OPEN_STRING_MIDI_HIGH_TO_LOW,
  DICTATION_STRING_NAMES_HIGH_TO_LOW,
  type FretboardAnswerEntry,
  midiForStringFretHighToLow,
} from '../utils/dictationSixStringTuning';
import FretboardHorizontalScroll from './FretboardHorizontalScroll';

/** Match `SevenStringScaleFretboard`: solid scale dots + slate “context” outline dots. */
const SCALE_NOTE_DOT_FILL = '#d97706';
const CONTEXT_DOT_FILL = '#64748b';
const CONTEXT_DOT_STROKE = '#475569';

/** Radius fits stringGap ≈ 30 (seven-string diagram uses r=13 with gap 32). */
const NOTE_DOT_R = 12;

export type DictationSixStringFretboardProps = {
  enabled: boolean;
  onAnswerAppend: (entry: FretboardAnswerEntry) => void;
  maxFret?: number;
  /** Play note when a fret is activated (caller provides audio) */
  onPlayMidi?: (midi: number) => void;
  /** If set, only these MIDIs are playable (scale dictation). */
  allowedMidis?: ReadonlySet<number>;
  /** When set with `intervalToDegree`, scale dots use degree colors (matches Scales page). */
  tonicPitchClass?: number;
  intervalToDegree?: Readonly<Record<number, string>>;
};

/** Match prior 0–12 neck density: pocket width from 13 columns over a fixed reference width. */
const SIX_REF_POCKETS = 13;
const SIX_REF_BOARD_W = 640;

function buildLayout(maxFret: number, numStrings: number) {
  const nutX = 40;
  const pocketW = SIX_REF_BOARD_W / SIX_REF_POCKETS;
  const numPockets = maxFret + 1;
  const boardW = pocketW * numPockets;
  const topY = 24;
  const stringGap = 30;
  const ys = Array.from({ length: numStrings }, (_, s) => topY + s * stringGap);
  const cellCenterX = (fret: number) => nutX + (fret + 0.5) * pocketW;
  const wireX = (i: number) => nutX + i * pocketW;
  return { nutX, boardW, topY, stringGap, ys, pocketW, cellCenterX, wireX, maxFret, numStrings };
}

export default function DictationSixStringFretboard({
  enabled,
  onAnswerAppend,
  maxFret = 24,
  onPlayMidi,
  allowedMidis,
  tonicPitchClass,
  intervalToDegree,
}: DictationSixStringFretboardProps) {
  const useDegreeColors = tonicPitchClass !== undefined && intervalToDegree !== undefined;
  const numStrings = DICTATION_OPEN_STRING_MIDI_HIGH_TO_LOW.length;
  const layout = buildLayout(maxFret, numStrings);
  const { nutX, boardW, ys, cellCenterX, wireX, maxFret: mf } = layout;
  const yLast = ys[ys.length - 1] ?? 0;
  const bottomY = yLast + 24;
  const vbW = nutX + boardW + 48;
  const vbH = bottomY + 32;
  const yTop = (ys[0] ?? 0) - 4;
  const yBot = (ys[numStrings - 1] ?? 0) + 4;
  const rightEdgeX = nutX + boardW;

  const handleCellClick = (
    stringIndexHighFirst: number,
    fret: number,
    ev: MouseEvent<SVGRectElement>,
  ) => {
    if (!enabled) return;
    const midi = midiForStringFretHighToLow(stringIndexHighFirst, fret);
    if (midi < ELECTRIC_GUITAR_LOW_MIDI || midi > ELECTRIC_GUITAR_HIGH_MIDI) return;
    if (allowedMidis && !allowedMidis.has(midi)) return;
    onPlayMidi?.(midi);
    if (ev.ctrlKey || ev.metaKey) return;
    onAnswerAppend({
      stringNum: stringIndexHighFirst + 1,
      fret,
      midi,
    });
  };

  const noteDots: ReactElement[] = [];
  for (let s = 0; s < numStrings; s++) {
    const y = ys[s]!;
    for (let fret = 0; fret <= mf; fret++) {
      const midi = midiForStringFretHighToLow(s, fret);
      const inRange = midi >= ELECTRIC_GUITAR_LOW_MIDI && midi <= ELECTRIC_GUITAR_HIGH_MIDI;
      const inScale = !allowedMidis || allowedMidis.has(midi);
      const cx = cellCenterX(fret);
      const cy = y;
      const label = midiToNoteLabel(midi);
      const fontSize = fret === 0 && label.length > 2 ? 8 : label.length > 3 ? 7.5 : 9;

      /* Past E2–E5 sample range: still show pitch (e.g. high e, frets 13–24); taps stay inert. */
      if (!inRange) {
        noteDots.push(
          <g key={`dot-${s}-${fret}`} opacity={0.92}>
            <circle
              cx={cx}
              cy={cy}
              r={NOTE_DOT_R}
              className="fill-stone-200 stroke-stone-400 dark:fill-stone-800 dark:stroke-stone-500"
              strokeWidth={1.2}
              strokeDasharray="4 3"
            />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              className="pointer-events-none select-none fill-stone-600 dark:fill-stone-300"
              style={{ fontSize: fret === 0 && label.length > 2 ? 7.5 : label.length > 3 ? 7 : 8.5, fontWeight: 600 }}
            >
              {label}
            </text>
          </g>,
        );
        continue;
      }

      if (inScale) {
        const fillHex =
          useDegreeColors && intervalToDegree
            ? degreeHexForMidi(tonicPitchClass!, midi, intervalToDegree) ?? SCALE_NOTE_DOT_FILL
            : SCALE_NOTE_DOT_FILL;
        noteDots.push(
          <g key={`dot-${s}-${fret}`}>
            <circle cx={cx} cy={cy} r={NOTE_DOT_R} fill={fillHex} opacity={0.95} />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              fill="white"
              className="pointer-events-none select-none"
              style={{ fontSize, fontWeight: 700 }}
            >
              {label}
            </text>
          </g>,
        );
      } else {
        noteDots.push(
          <g key={`dot-${s}-${fret}`} opacity={0.88}>
            <circle
              cx={cx}
              cy={cy}
              r={NOTE_DOT_R}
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
              style={{ fontSize, fontWeight: 700 }}
            >
              {label}
            </text>
          </g>,
        );
      }
    }
  }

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
        strokeWidth={1.1}
      />,
    );
  }

  const hitCells = [];
  for (let s = 0; s < numStrings; s++) {
    const y = ys[s]!;
    for (let fret = 0; fret <= mf; fret++) {
      const midi = midiForStringFretHighToLow(s, fret);
      const inRange = midi >= ELECTRIC_GUITAR_LOW_MIDI && midi <= ELECTRIC_GUITAR_HIGH_MIDI;
      const inScale = !allowedMidis || allowedMidis.has(midi);
      const clickable = enabled && inRange && inScale;
      const w = layout.pocketW;
      const x0 = nutX + fret * layout.pocketW;
      hitCells.push(
        <rect
          key={`hit-${s}-${fret}`}
          x={x0 + 1}
          y={y - layout.stringGap / 2 + 1}
          width={w - 2}
          height={layout.stringGap - 2}
          className={
            clickable
              ? 'cursor-pointer fill-transparent hover:fill-amber-500/15 dark:hover:fill-amber-400/10'
              : `pointer-events-none fill-transparent ${
                  !inRange ? 'opacity-20' : inRange && !inScale ? 'opacity-25' : 'opacity-40'
                }`
          }
          rx={2}
          onClick={(e) => handleCellClick(s, fret, e)}
        />,
      );
    }
  }

  const stringLines = ys.map((sy) => (
    <line
      key={sy}
      x1={nutX - 4}
      y1={sy}
      x2={rightEdgeX + 6}
      y2={sy}
      className="stroke-stone-400 dark:stroke-stone-500"
      strokeWidth={1.35}
    />
  ));

  return (
    <FretboardHorizontalScroll>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        width={vbW}
        height={vbH}
        preserveAspectRatio="xMidYMid meet"
        className="block shrink-0"
        role="img"
        aria-label="Six-string fretboard — click frets to enter your transcription; Ctrl-click to preview pitch only"
      >
          <rect x={0} y={0} width={vbW} height={vbH} className="fill-amber-50 dark:fill-gray-950" />
          {stringLines}
          <line
            x1={nutX}
            y1={yTop}
            x2={nutX}
            y2={yBot}
            className="stroke-stone-700 dark:stroke-stone-500"
            strokeWidth={4}
            strokeLinecap="round"
          />
          {fretLines}
          <line
            x1={rightEdgeX}
            y1={yTop}
            x2={rightEdgeX}
            y2={yBot}
            className="stroke-stone-500 dark:stroke-stone-600"
            strokeWidth={1.1}
          />
          {noteDots}
          {hitCells}
          {DICTATION_STRING_NAMES_HIGH_TO_LOW.map((name, s) => (
            <text
              key={`nl-${s}`}
              x={nutX - 8}
              y={ys[s]!}
              textAnchor="end"
              dominantBaseline="central"
              className="pointer-events-none fill-stone-600 text-[11px] font-mono font-bold dark:fill-stone-300"
            >
              {name}
            </text>
          ))}
          {Array.from({ length: mf + 1 }, (_, fret) => (
            <text
              key={`fn-${fret}`}
              x={cellCenterX(fret)}
              y={bottomY - 2}
              textAnchor="middle"
              className="pointer-events-none fill-stone-400 text-[10px] font-mono dark:fill-stone-500"
            >
              {fret}
            </text>
          ))}
      </svg>
    </FretboardHorizontalScroll>
  );
}
