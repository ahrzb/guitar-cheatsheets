import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Fretboard, Note as FretboardNote, String as FretboardString } from '../components/Fretboard';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import { groupLabelToSlug, slugToGroupLabel, slugToStringSet, stringSetToSlug } from '../utils/urlState';
import {
  enumerateVoicingShapes,
  placeVoicingShapeOnNeck,
  VOICING_STRING_NAMES,
  VOICING_OPEN_MIDIS,
  type VoicingShape,
} from '../utils/voicingEnumerator';

// ─── Chord catalog ─────────────────────────────────────────────────────────────

type ChordDef   = { label: string; intervals: number[] };
type ChordGroup = { label: string; chords: ChordDef[] };

const CHORD_GROUPS: ChordGroup[] = [
  {
    label: 'Triads',
    chords: [
      { label: 'Major',       intervals: [0, 4, 7] },
      { label: 'Minor',       intervals: [0, 3, 7] },
      { label: 'Diminished',  intervals: [0, 3, 6] },
      { label: 'Augmented',   intervals: [0, 4, 8] },
      { label: 'Sus2',        intervals: [0, 2, 7] },
      { label: 'Sus4',        intervals: [0, 5, 7] },
    ],
  },
  {
    label: '7th Shells',
    chords: [
      { label: 'Dominant 7',    intervals: [0, 4, 10] },
      { label: 'Major 7',       intervals: [0, 4, 11] },
      { label: 'Minor 7',       intervals: [0, 3, 10] },
      { label: 'Minor-Major 7', intervals: [0, 3, 11] },
    ],
  },
  {
    label: 'Power+Add',
    chords: [
      { label: 'Power add2',  intervals: [0, 2,  7] },
      { label: 'Power add4',  intervals: [0, 5,  7] },
      { label: 'Power add6',  intervals: [0, 7,  9] },
      { label: 'Power add♭7', intervals: [0, 7, 10] },
      { label: 'Power add7',  intervals: [0, 7, 11] },
    ],
  },
  {
    label: 'Clusters',
    chords: [
      { label: 'Major',    intervals: [0, 4, 5] },
      { label: 'Minor',    intervals: [0, 3, 5] },
      { label: 'Phrygian', intervals: [0, 1, 5] },
    ],
  },
];

// ─── String sets ──────────────────────────────────────────────────────────────

const STRING_SETS = ['E–A–D', 'A–D–G', 'D–G–B', 'G–B–e'] as const;
type StringSet = typeof STRING_SETS[number];

const STRING_SET_INDICES: Record<StringSet, [number, number, number]> = {
  'E–A–D': [0, 1, 2],
  'A–D–G': [1, 2, 3],
  'D–G–B': [2, 3, 4],
  'G–B–e': [3, 4, 5],
};

/** All movable 3-string shapes for the given intervals on the given string set. */
function shapesOnStringSet(intervals: number[], set: StringSet): VoicingShape[] {
  const target  = STRING_SET_INDICES[set];
  const n       = new Set(intervals).size;
  return enumerateVoicingShapes(intervals, 4).filter(shape => {
    if (shape.stringCount !== n) return false;
    const got = shape.notes.map(note => note.stringIdx).sort((a, b) => a - b);
    return got.length === target.length && got.every((idx, i) => idx === target[i]);
  });
}

// ─── Shape card ────────────────────────────────────────────────────────────────

const ROOT_PC   = 9;                       // A gives comfortable neck positions
const ROOT_NAME = PITCH_CLASS_NAMES[ROOT_PC]!;

function ShapeCard({ shape }: { shape: VoicingShape }) {
  // Pick the lowest fully-fretted placement (no open strings)
  const placement = useMemo(() => {
    const placements = placeVoicingShapeOnNeck(shape, ROOT_PC, 0, 22);
    return placements.find(p => Math.min(...p.notes.map(n => n.fret)) >= 1) ?? null;
  }, [shape]);

  if (!placement) return null;

  const notes    = placement.notes;
  const minFret  = Math.min(...notes.map(n => n.fret));
  const numFrets = 5; // fixed width so all cards align in the grid

  // High string first so the diagram reads treble-at-top (HCV order)
  const stringIndices = [...new Set(notes.map(n => n.stringIdx))].sort((a, b) => b - a);

  return (
    <div className="shrink-0">
      <Fretboard
        tonic={ROOT_NAME}
        frets="relative"
        fretRef={minFret}
        lowestFret={minFret}
        numFrets={numFrets}
        openStringMidis={VOICING_OPEN_MIDIS}
        colorMode="interval"
        labelMode="interval"
        showPlayButton={false}
        showGhostPreview={false}
        clickToPlay
      >
        {stringIndices.map(si => {
          const tune = VOICING_STRING_NAMES[si]!;
          const note = notes.find(n => n.stringIdx === si)!;
          return (
            <FretboardString key={tune} tune={tune}>
              <FretboardNote fret={note.fret - minFret} />
            </FretboardString>
          );
        })}
      </Fretboard>
    </div>
  );
}

// ─── Shapes page ──────────────────────────────────────────────────────────────

export default function Triads() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [groupIdx, setGroupIdx] = useState(() => {
    const groupSlug = searchParams.get('group');
    if (groupSlug) {
      const label = slugToGroupLabel(groupSlug);
      if (label) {
        const idx = CHORD_GROUPS.findIndex(g => g.label === label);
        if (idx !== -1) return idx;
      }
    }
    return 0;
  });

  const [stringSet, setStringSet] = useState<StringSet>(() => {
    const strSlug = searchParams.get('strings');
    if (strSlug) {
      const set = slugToStringSet(strSlug);
      if (set && (STRING_SETS as readonly string[]).includes(set)) return set as StringSet;
    }
    return 'G–B–e';
  });

  const group = CHORD_GROUPS[groupIdx]!;

  // ── URL sync ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const groupSlug = groupLabelToSlug(group.label);
    const strSlug = stringSetToSlug(stringSet);
    navigate(`/triads?group=${groupSlug}&strings=${strSlug}`, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupIdx, stringSet]);

  // For each chord type in the selected category, pre-compute shapes for the selected string set
  const chordShapes = useMemo(
    () => group.chords.map(chord => ({
      label:  chord.label,
      shapes: shapesOnStringSet(chord.intervals, stringSet),
    })),
    [group, stringSet],
  );

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">

      {/* ── Category tabs ── */}
      <div className="flex flex-wrap gap-1">
        {CHORD_GROUPS.map((g, i) => (
          <button
            key={g.label}
            type="button"
            onClick={() => setGroupIdx(i)}
            className={`rounded px-3 py-1 text-xs font-semibold transition-colors ${
              i === groupIdx
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-gray-800 dark:text-stone-300 dark:hover:bg-gray-700'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* ── String set selector ── */}
      <div className="flex flex-wrap gap-1">
        {STRING_SETS.map(set => (
          <button
            key={set}
            type="button"
            onClick={() => setStringSet(set)}
            className={`rounded px-3 py-1 font-mono text-xs font-semibold transition-colors ${
              set === stringSet
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-gray-800 dark:text-stone-300 dark:hover:bg-gray-700'
            }`}
          >
            {set}
          </button>
        ))}
      </div>

      {/* ── Shape diagrams — one row per chord type ── */}
      <div className="space-y-8">
        {chordShapes.map(({ label, shapes }) =>
          shapes.length === 0 ? null : (
            <div key={label} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                {label}
              </h2>
              <div
                className="grid gap-x-3 gap-y-4"
                style={{ gridTemplateColumns: 'repeat(auto-fill, 241px)' }}
              >
                {shapes.map((shape, i) => (
                  <ShapeCard key={i} shape={shape} />
                ))}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
