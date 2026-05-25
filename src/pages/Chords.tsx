import { useCallback, useMemo, useRef, useState } from 'react';
import { useGuitarAudio } from '../audio/useGuitarAudio';
import { Fretboard, Note as FretboardNote, String as FretboardString, type FretboardHandle } from '../components/Fretboard';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import {
  getAllPlacedVoicings,
  VOICING_STRING_NAMES,
  SIX_STRING_HCV_TUNES,
  VOICING_OPEN_MIDIS,
} from '../utils/voicingEnumerator';

// ─── Chord quality catalog ────────────────────────────────────────────────────

const CHORD_QUALITIES: Array<{
  id: string;
  label: string;
  suffix: string;
  intervals: number[];
}> = [
  { id: 'maj',   label: 'maj',  suffix: '',     intervals: [0, 4, 7]      },
  { id: 'min',   label: 'm',    suffix: 'm',    intervals: [0, 3, 7]      },
  { id: 'dim',   label: '°',    suffix: '°',    intervals: [0, 3, 6]      },
  { id: 'aug',   label: '+',    suffix: '+',    intervals: [0, 4, 8]      },
  { id: 'sus2',  label: 'sus2', suffix: 'sus2', intervals: [0, 2, 7]      },
  { id: 'sus4',  label: 'sus4', suffix: 'sus4', intervals: [0, 5, 7]      },
  { id: 'maj7',  label: 'Δ7',   suffix: 'Δ7',   intervals: [0, 4, 7, 11]  },
  { id: 'min7',  label: 'm7',   suffix: 'm7',   intervals: [0, 3, 7, 10]  },
  { id: 'dom7',  label: '7',    suffix: '7',    intervals: [0, 4, 7, 10]  },
  { id: 'hdim7', label: 'ø7',   suffix: 'ø7',   intervals: [0, 3, 6, 10]  },
  { id: 'dim7',  label: '°7',   suffix: '°7',   intervals: [0, 3, 6, 9]   },
  { id: 'mmaj7', label: 'mΔ7',  suffix: 'mΔ7',  intervals: [0, 3, 7, 11]  },
];

type ChordQuality = typeof CHORD_QUALITIES[number];

// ─── Tonic picker ─────────────────────────────────────────────────────────────

function TonicPicker({ value, onChange }: { value: number; onChange: (pc: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {PITCH_CLASS_NAMES.map((name, pc) => (
        <button
          key={pc}
          type="button"
          onClick={() => onChange(pc)}
          className={`min-w-[2rem] rounded px-2 py-1 text-xs font-semibold transition-colors ${
            pc === value
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-gray-800 dark:text-stone-300 dark:hover:bg-gray-700'
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

// ─── Quality picker ───────────────────────────────────────────────────────────

function QualityPicker({
  value,
  onChange,
}: {
  value: ChordQuality | null;
  onChange: (q: ChordQuality) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {CHORD_QUALITIES.map((q) => (
        <button
          key={q.id}
          type="button"
          onClick={() => onChange(q)}
          className={`rounded px-3 py-1 text-xs font-semibold transition-colors ${
            value?.id === q.id
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-gray-800 dark:text-stone-300 dark:hover:bg-gray-700'
          }`}
        >
          {q.label}
        </button>
      ))}
    </div>
  );
}

// ─── String count filter ──────────────────────────────────────────────────────

const STRING_FILTERS: Array<{ label: string; value: number | null }> = [
  { label: '3 strings', value: 3 },
  { label: '4 strings', value: 4 },
  { label: 'All',       value: null },
];

// ─── Chords page ──────────────────────────────────────────────────────────────

export default function Chords() {
  const [tonicPitchClass, setTonicPitchClass] = useState(9); // A
  const [selectedQuality, setSelectedQuality] = useState<ChordQuality | null>(null);
  const [stringCountFilter, setStringCountFilter] = useState<number | null>(3);
  const [labelView, setLabelView] = useState<'intervals' | 'notes'>('intervals');
  const [hoveredIds, setHoveredIds] = useState<ReadonlySet<number>>(new Set());

  const { ready: guitarReady } = useGuitarAudio();
  const fretboardRef = useRef<FretboardHandle>(null);

  const allPlacedVoicings = useMemo(() => {
    if (!selectedQuality) return [];
    return getAllPlacedVoicings(selectedQuality.intervals, tonicPitchClass, { maxSpan: 4 });
  }, [selectedQuality, tonicPitchClass]);

  const filteredVoicings = useMemo(
    () =>
      stringCountFilter === null
        ? allPlacedVoicings
        : allPlacedVoicings.filter(v => v.notes.length === stringCountFilter),
    [allPlacedVoicings, stringCountFilter],
  );

  const openStringTunes = useMemo(() => {
    const set = new Set<string>();
    for (const v of filteredVoicings) {
      for (const note of v.notes) {
        if (note.fret === 0) {
          const tune = VOICING_STRING_NAMES[note.stringIdx];
          if (tune) set.add(tune);
        }
      }
    }
    return set;
  }, [filteredVoicings]);

  const highlightedOpenTunes = useMemo(() => {
    const set = new Set<string>();
    if (hoveredIds.size === 0) return set;
    for (const v of filteredVoicings) {
      if (!hoveredIds.has(v.placementId)) continue;
      for (const note of v.notes) {
        if (note.fret === 0) {
          const tune = VOICING_STRING_NAMES[note.stringIdx];
          if (tune) set.add(tune);
        }
      }
    }
    return set;
  }, [hoveredIds, filteredVoicings]);

  const cellToIds = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const v of filteredVoicings) {
      for (const note of v.notes) {
        const tune = VOICING_STRING_NAMES[note.stringIdx];
        if (!tune) continue;
        const key = `${tune}:${note.fret}`;
        const set = map.get(key) ?? new Set<number>();
        set.add(v.placementId);
        map.set(key, set);
      }
    }
    return map;
  }, [filteredVoicings]);

  const onCellHover = useCallback((cell: { tune: string; fret: number } | null) => {
    if (cell === null) { setHoveredIds(new Set()); return; }
    const ids = cellToIds.get(`${cell.tune}:${cell.fret}`);
    if (ids && ids.size > 0) setHoveredIds(ids);
  }, [cellToIds]);

  const onCellClick = useCallback((tune: string, fret: number) => {
    const ids = cellToIds.get(`${tune}:${fret}`);
    if (!ids || !fretboardRef.current) return;
    // Play the smallest-span voicing at this position
    const candidates = filteredVoicings.filter(v => ids.has(v.placementId));
    const best = candidates.reduce((a, b) => a.span <= b.span ? a : b);
    if (!best) return;
    fretboardRef.current.playFrets(
      best.notes.map(n => ({ tune: VOICING_STRING_NAMES[n.stringIdx]!, fret: n.fret })),
    );
  }, [cellToIds, filteredVoicings]);

  const chordLabel = useMemo(() => {
    if (!selectedQuality) return null;
    const root = PITCH_CLASS_NAMES[tonicPitchClass] ?? '';
    return `${root}${selectedQuality.suffix}`;
  }, [selectedQuality, tonicPitchClass]);

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* Root + Quality */}
      <div className="space-y-2">
        <TonicPicker value={tonicPitchClass} onChange={setTonicPitchClass} />
        <QualityPicker value={selectedQuality} onChange={setSelectedQuality} />
      </div>

      {/* Filter row */}
      {selectedQuality && (
        <div className="flex flex-wrap items-center gap-3">
          {chordLabel && (
            <span className="text-sm font-medium text-stone-600 dark:text-stone-400">
              {chordLabel} voicings
            </span>
          )}
          <div className="ml-auto flex items-center gap-3">
            <div className="flex gap-1">
              {(['intervals', 'notes'] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setLabelView(v)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    labelView === v
                      ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-gray-800 dark:text-stone-400 dark:hover:bg-gray-700'
                  }`}
                >
                  {v === 'intervals' ? 'Intervals' : 'Notes'}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
            {STRING_FILTERS.map(({ label, value }) => (
              <button
                key={label}
                type="button"
                onClick={() => setStringCountFilter(value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  stringCountFilter === value
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-gray-800 dark:text-stone-400 dark:hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
            </div>
          </div>
        </div>
      )}

      {/* Fretboard */}
      {selectedQuality ? (
        <section aria-label={`${chordLabel ?? 'Chord'} voicings on fretboard`}>
          {filteredVoicings.length === 0 ? (
            <p className="text-sm text-stone-400 dark:text-stone-500">
              No voicings found for this filter.
            </p>
          ) : (
            <Fretboard
              ref={fretboardRef}
              fluid
              frets="absolute"
              lowestFret={0}
              numFrets={23}
              openStringMidis={VOICING_OPEN_MIDIS}
              tonic={PITCH_CLASS_NAMES[tonicPitchClass]}
              colorMode="interval"
              labelMode={labelView === 'intervals' ? 'interval' : 'pitch'}
              showPlayButton={false}
              showGhostPreview={false}
              onCellHover={onCellHover}
              onCellClick={guitarReady ? onCellClick : undefined}
              highlightedOpenTunes={highlightedOpenTunes}
            >
              {SIX_STRING_HCV_TUNES.map(tune => {
                const stringIdx = VOICING_STRING_NAMES.indexOf(tune as typeof VOICING_STRING_NAMES[number]);
                return (
                  <FretboardString key={tune} tune={tune} open={openStringTunes.has(tune)}>
                    {filteredVoicings.flatMap(v =>
                      v.notes
                        .filter(n => n.stringIdx === stringIdx && n.fret > 0)
                        .map(n => (
                          <FretboardNote
                            key={`${v.placementId}:${n.fret}`}
                            fret={n.fret}
                            highlight={hoveredIds.has(v.placementId)}
                          />
                        ))
                    )}
                  </FretboardString>
                );
              })}
            </Fretboard>
          )}
        </section>
      ) : (
        <p className="text-sm text-stone-400 dark:text-stone-500">
          Select a chord quality above to see its voicings on the neck.
        </p>
      )}
    </div>
  );
}
