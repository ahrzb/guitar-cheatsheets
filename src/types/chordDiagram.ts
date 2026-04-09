/** Frets per string: muted, open (0), or positive fret number. */
export type FretValue = number | 'x';

/** Data consumed by `ChordDiagram` (Triads page and voicing helpers). */
export type ChordDiagramChord = {
  name: string;
  frets: FretValue[];
  baseFret?: number;
  numFrets?: number;
  labels?: (string | null | undefined)[];
  scaleDotLabels?: (string | null | undefined)[] | null;
  scaleDotInScale?: (boolean | null | undefined)[] | null;
  displayStrings?: readonly number[];
  relativeFrets?: boolean;
  centered?: boolean;
};

/** Mode context for hover hints on empty cells. */
export type HoverMode = { intervals: number[]; degrees: string[] };

/** A·D·G triad voicing on the Triads page (`centered` diagrams). */
export type AdgTriadShape = ChordDiagramChord & {
  displayStrings: readonly number[];
  centered: boolean;
};
