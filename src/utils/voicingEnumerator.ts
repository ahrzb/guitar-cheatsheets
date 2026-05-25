/**
 * Guitar voicing enumerator.
 *
 * Finds all movable chord shapes (no open strings) for a given interval set
 * within a maximum fret span, across all contiguous string subsets.
 */

/** Semitones from low E for each string (index 0 = low E, 5 = high e). */
export const VOICING_STRING_SEMITONES = [0, 5, 10, 15, 19, 24] as const;

/** String names low→high — index matches VOICING_STRING_SEMITONES. */
export const VOICING_STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'] as const;

/** Open-string MIDI values by string name. */
export const VOICING_OPEN_MIDIS: Record<string, number> = {
  E: 40, A: 45, D: 50, G: 55, B: 59, e: 64,
};

/** HCV display order (high string first = top of fretboard table). */
export const SIX_STRING_HCV_TUNES = ['e', 'B', 'G', 'D', 'A', 'E'] as const;

export type VoicingNote = {
  stringIdx: number; // 0 = low E, 5 = high e
  relFret:   number; // ≥ 0, relative to the lowest fret in the shape
  interval:  number; // semitones from chord root (0 = root)
};

export type VoicingShape = {
  notes:       VoicingNote[];
  rootRelFret: number; // which relFret is the root note
  span:        number; // max relFret (min is always 0)
  stringCount: number;
};

export type PlacedNote = {
  stringIdx: number;
  fret:      number; // absolute neck fret
  interval:  number;
};

export type PlacedVoicing = {
  notes:       PlacedNote[];
  span:        number;
  shapeIdx:    number;
  placementId: number;
};

let _nextId = 0;

/**
 * Enumerate all movable voicing shapes for the given chord intervals.
 * Intervals must include 0 (root). Results are sorted simplest-first
 * (fewest strings, then smallest span, then lowest starting string).
 */
export function enumerateVoicingShapes(
  intervals: number[],
  maxSpan = 4,
): VoicingShape[] {
  const distinct = [...new Set(intervals)].sort((a, b) => a - b);
  const n = distinct.length;
  const result: VoicingShape[] = [];
  const seen = new Set<string>();

  for (let startStr = 0; startStr < 6; startStr++) {
    const maxNumStr = 6 - startStr;
    for (let numStr = n; numStr <= maxNumStr; numStr++) {
      const strings = Array.from({ length: numStr }, (_, i) => startStr + i);
      // assignment[i] = index into `distinct` for strings[i]
      const totalCombos = Math.pow(n, numStr);

      for (let combo = 0; combo < totalCombos; combo++) {
        const assignment: number[] = [];
        let c = combo;
        for (let i = 0; i < numStr; i++) {
          assignment.push(c % n);
          c = Math.floor(c / n);
        }

        // All distinct intervals must appear at least once
        if (new Set(assignment).size !== n) continue;

        // Locate the root (interval 0 = distinct index 0)
        const rootLocalIdx = assignment.indexOf(0);
        if (rootLocalIdx === -1) continue;

        const rootGlobalStr = strings[rootLocalIdx]!;
        const rootSt = VOICING_STRING_SEMITONES[rootGlobalStr]!;

        // For each string compute candidates: base + k*12, keeping values that
        // might participate in a ≤maxSpan shape. We try multiple octaves because
        // a string above the root can play the same pitch class either slightly
        // below the root fret (negative relFret) OR one octave up (positive).
        // E.g. major 3rd on G-string when rooted on low-E: base = 4–15 = –11,
        //   but base+12 = 1 is the reachable guitar position.
        const candidatesPerString: number[][] = strings.map((str, i) => {
          const strSt = VOICING_STRING_SEMITONES[str]!;
          const base = distinct[assignment[i]!]! - (strSt - rootSt);
          const cands: number[] = [];
          for (let k = -2; k <= 2; k++) {
            const f = base + k * 12;
            if (f >= -maxSpan && f <= maxSpan + 12) cands.push(f);
          }
          if (cands.length === 0) cands.push(base);
          return cands;
        });

        // Iterate the cartesian product of per-string candidates
        const numCands = candidatesPerString.map(c => c.length);
        const totalInner = numCands.reduce((a, b) => a * b, 1);

        for (let inner = 0; inner < totalInner; inner++) {
          const relFrets: number[] = [];
          let ci = inner;
          for (let i = 0; i < numStr; i++) {
            relFrets.push(candidatesPerString[i]![ci % numCands[i]!]!);
            ci = Math.floor(ci / numCands[i]!);
          }

          const minF = Math.min(...relFrets);
          const maxF = Math.max(...relFrets);
          if (maxF - minF > maxSpan) continue;

          // Normalize so min = 0
          const norm = relFrets.map(f => f - minF);
          const key = strings.map((s, i) => `${s}:${norm[i]}`).join('|');
          if (seen.has(key)) continue;
          seen.add(key);

          result.push({
            notes: strings.map((str, i) => ({
              stringIdx: str,
              relFret:   norm[i]!,
              interval:  distinct[assignment[i]!]!,
            })),
            rootRelFret: norm[rootLocalIdx]!,
            span:        maxF - minF,
            stringCount: numStr,
          });
        }
      }
    }
  }

  result.sort((a, b) =>
    a.stringCount !== b.stringCount ? a.stringCount - b.stringCount :
    a.span !== b.span               ? a.span - b.span :
    a.notes[0]!.stringIdx - b.notes[0]!.stringIdx,
  );

  return result;
}

/**
 * Place a voicing shape at the given tonic pitch class.
 * Returns all valid instances across the neck (frets 1–maxFret).
 * Tries the lowest valid position, then +12, +24 for higher octaves.
 */
export function placeVoicingShapeOnNeck(
  shape: VoicingShape,
  tonicPc: number,
  shapeIdx: number,
  maxFret = 22,
): PlacedVoicing[] {
  const rootNote = shape.notes.find(n => n.interval === 0);
  if (!rootNote) return [];

  const rootTune = VOICING_STRING_NAMES[rootNote.stringIdx];
  if (!rootTune) return [];
  const rootOpenMidi = VOICING_OPEN_MIDIS[rootTune];
  if (rootOpenMidi === undefined) return [];

  const rootOpenPc = rootOpenMidi % 12;
  const rawRootFret = ((tonicPc - rootOpenPc) % 12 + 12) % 12;
  // shapeBase is the absolute fret where relFret=0 lands
  const rawShapeBase = rawRootFret - shape.rootRelFret;

  const result: PlacedVoicing[] = [];

  for (const octShift of [0, 12, 24]) {
    const shapeBase = rawShapeBase + octShift;
    const notes: PlacedNote[] = shape.notes.map(note => ({
      stringIdx: note.stringIdx,
      fret:      note.relFret + shapeBase,
      interval:  note.interval,
    }));

    const minAbs = Math.min(...notes.map(n => n.fret));
    const maxAbs = Math.max(...notes.map(n => n.fret));
    if (minAbs < 1 || maxAbs > maxFret) continue;

    result.push({ notes, span: shape.span, shapeIdx, placementId: _nextId++ });
  }

  return result;
}

/**
 * Enumerate shapes then place them all for the given tonic.
 * Returns placed voicings sorted simplest-first.
 */
export function getAllPlacedVoicings(
  intervals: number[],
  tonicPc: number,
  opts: { maxSpan?: number; maxStringCount?: number } = {},
): PlacedVoicing[] {
  const { maxSpan = 4, maxStringCount = 6 } = opts;
  const shapes = enumerateVoicingShapes(intervals, maxSpan);
  const all: PlacedVoicing[] = [];
  for (let i = 0; i < shapes.length; i++) {
    if (shapes[i]!.stringCount > maxStringCount) continue;
    all.push(...placeVoicingShapeOnNeck(shapes[i]!, tonicPc, i));
  }
  return all;
}
