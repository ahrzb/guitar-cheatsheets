import { useCallback, useMemo, useRef, useState } from 'react';
import { useGuitarAudio } from '../audio/useGuitarAudio';
import ScaleSearchCombobox, { type ScaleSearchComboboxHandle } from '../components/ScaleSearchCombobox';
import { Fretboard, Note as FretboardNote, String as FretboardString, type FretboardHandle } from '../components/Fretboard';
import {
  DEFAULT_PICKER,
  FLAT_SCALE_OPTIONS,
  catalogKeyForActiveSteps,
  findScale,
} from '../data/scaleHierarchy';
import {
  buildScaleFromHierarchy,
  buildScaleFromPickerKey,
  degreeSetsFromScale,
} from '../utils/catalogScale';
import { computeChordQualities, type ChordQualityInfo } from '../utils/chordQuality';
import { degreeLabelForSemitone } from '../utils/chromaticDegreeLabels';
import { DEGREE_HEX } from '../utils/musicDegrees';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import {
  getAllPlacedVoicings,
  VOICING_STRING_NAMES,
  SIX_STRING_HCV_TUNES,
  VOICING_OPEN_MIDIS,
  type PlacedVoicing,
} from '../utils/voicingEnumerator';

// ─── Tonic picker ────────────────────────────────────────────────────────────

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

// ─── Chord chip ──────────────────────────────────────────────────────────────

function ChordChip({
  info,
  selected,
  onClick,
}: {
  info: ChordQualityInfo;
  selected: boolean;
  onClick: () => void;
}) {
  const bg = DEGREE_HEX[info.rootDeg] ?? '#888';
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ backgroundColor: selected ? bg : undefined, borderColor: bg }}
      className={`rounded-lg border-2 px-3 py-1 text-sm font-semibold transition-all ${
        selected
          ? 'text-white shadow-md'
          : 'bg-white text-stone-700 hover:text-stone-900 dark:bg-gray-900 dark:text-stone-300'
      }`}
    >
      {info.romanNumeral}
    </button>
  );
}

// ─── String count filter ────────────────────────────────────────────────────

const STRING_FILTERS: Array<{ label: string; value: number | null }> = [
  { label: '3 strings', value: 3 },
  { label: '4 strings', value: 4 },
  { label: 'All',       value: null },
];

// ─── Chords page ─────────────────────────────────────────────────────────────

export default function Chords() {
  const [degreeSets, setDegreeSets] = useState(() =>
    degreeSetsFromScale(
      buildScaleFromHierarchy(
        findScale(DEFAULT_PICKER.familyId, DEFAULT_PICKER.branchId, DEFAULT_PICKER.scaleId),
        DEFAULT_PICKER,
      ),
    ),
  );
  const activeSteps = degreeSets.active;

  const [tonicPitchClass, setTonicPitchClass] = useState(9); // A
  const [selectedRootSt, setSelectedRootSt] = useState<number | null>(null);
  const [stringCountFilter, setStringCountFilter] = useState<number | null>(3);
  const [hoveredCell, setHoveredCell] = useState<{ tune: string; fret: number } | null>(null);

  const { ready: guitarReady } = useGuitarAudio();
  const scaleSearchRef = useRef<ScaleSearchComboboxHandle>(null);
  const fretboardRef = useRef<FretboardHandle>(null);

  const resolvedCatalogKey = useMemo(
    () => catalogKeyForActiveSteps(FLAT_SCALE_OPTIONS, activeSteps),
    [activeSteps],
  );

  const onScalePick = useCallback((value: string, tonic?: number) => {
    if (value === '__custom__') return;
    setDegreeSets(degreeSetsFromScale(buildScaleFromPickerKey(value)));
    if (tonic !== undefined) setTonicPitchClass(((tonic % 12) + 12) % 12);
    setSelectedRootSt(null);
  }, []);

  // Diatonic chords for the active scale
  const chordQualities = useMemo(() => computeChordQualities(activeSteps), [activeSteps]);

  // Sorted by scale degree (semitone order)
  const sortedChords = useMemo<[number, ChordQualityInfo][]>(
    () => [...chordQualities.entries()].sort((a, b) => a[0] - b[0]),
    [chordQualities],
  );

  // Selected chord info
  const selectedChord = useMemo(
    () => (selectedRootSt !== null ? chordQualities.get(selectedRootSt) ?? null : null),
    [chordQualities, selectedRootSt],
  );

  // Intervals relative to chord root (not scale tonic)
  const chordIntervals = useMemo(() => {
    if (!selectedChord) return null;
    const { rootSt, thirdSt, fifthSt } = selectedChord;
    return [
      0,
      (thirdSt - rootSt + 12) % 12,
      (fifthSt - rootSt + 12) % 12,
    ];
  }, [selectedChord]);

  // Pitch class of the chord root
  const chordTonicPc = useMemo(() => {
    if (!selectedChord) return null;
    return (tonicPitchClass + selectedChord.rootSt) % 12;
  }, [selectedChord, tonicPitchClass]);

  // All placed voicings for the selected chord
  const allPlacedVoicings = useMemo(() => {
    if (!chordIntervals || chordTonicPc === null) return [];
    return getAllPlacedVoicings(chordIntervals, chordTonicPc, { maxSpan: 4 });
  }, [chordIntervals, chordTonicPc]);

  // Filtered by string count
  const filteredVoicings = useMemo(
    () =>
      stringCountFilter === null
        ? allPlacedVoicings
        : allPlacedVoicings.filter(v => v.notes.length === stringCountFilter),
    [allPlacedVoicings, stringCountFilter],
  );

  // Map (tune:fret) → PlacedVoicing for hover/click
  const cellToVoicing = useMemo(() => {
    const map = new Map<string, PlacedVoicing>();
    for (const v of filteredVoicings) {
      for (const note of v.notes) {
        const tune = VOICING_STRING_NAMES[note.stringIdx];
        if (tune) map.set(`${tune}:${note.fret}`, v);
      }
    }
    return map;
  }, [filteredVoicings]);

  const hoveredVoicing = useMemo(() => {
    if (!hoveredCell) return null;
    return cellToVoicing.get(`${hoveredCell.tune}:${hoveredCell.fret}`) ?? null;
  }, [hoveredCell, cellToVoicing]);

  const onCellHover = useCallback((cell: { tune: string; fret: number } | null) => {
    setHoveredCell(cell);
  }, []);

  const onCellClick = useCallback((tune: string, fret: number) => {
    const voicing = cellToVoicing.get(`${tune}:${fret}`);
    if (!voicing || !fretboardRef.current) return;
    fretboardRef.current.playFrets(
      voicing.notes.map(n => ({ tune: VOICING_STRING_NAMES[n.stringIdx]!, fret: n.fret })),
    );
  }, [cellToVoicing]);

  // Which chord's root note name to show in the subtitle
  const chordLabel = useMemo(() => {
    if (!selectedChord) return null;
    const rootName = PITCH_CLASS_NAMES[(tonicPitchClass + selectedChord.rootSt) % 12];
    return `${rootName} ${selectedChord.quality}`;
  }, [selectedChord, tonicPitchClass]);

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* Scale + Tonic */}
      <div className="flex w-full min-w-0 flex-col gap-3">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-48">
            <ScaleSearchCombobox
              ref={scaleSearchRef}
              flatOptions={FLAT_SCALE_OPTIONS}
              value={resolvedCatalogKey ?? '__custom__'}
              isCustom={resolvedCatalogKey === null}
              onPick={onScalePick}
              containerClassName="relative w-full min-w-0 max-w-full"
              showSelectionCaption={false}
            />
          </div>
        </div>
        <TonicPicker value={tonicPitchClass} onChange={setTonicPitchClass} />
      </div>

      {/* Chord selector */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-400 dark:text-stone-500">
          Diatonic chords — select one
        </p>
        <div className="flex flex-wrap gap-2">
          {sortedChords.map(([rootSt, info]) => (
            <ChordChip
              key={rootSt}
              info={info}
              selected={selectedRootSt === rootSt}
              onClick={() => setSelectedRootSt(r => r === rootSt ? null : rootSt)}
            />
          ))}
        </div>
      </div>

      {/* String count filter + chord name */}
      {selectedChord && (
        <div className="flex flex-wrap items-center gap-3">
          {chordLabel && (
            <span className="text-sm font-medium text-stone-600 dark:text-stone-400">
              {chordLabel} voicings
            </span>
          )}
          <div className="ml-auto flex gap-1">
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
      )}

      {/* Fretboard */}
      {selectedChord ? (
        <section aria-label={`${chordLabel ?? 'Chord'} voicings on fretboard`}>
          {filteredVoicings.length === 0 ? (
            <p className="text-sm text-stone-400 dark:text-stone-500">
              No movable voicings found for this filter.
            </p>
          ) : (
            <Fretboard
              ref={fretboardRef}
              fluid
              frets="absolute"
              lowestFret={0}
              numFrets={22}
              openStringMidis={VOICING_OPEN_MIDIS}
              colorMode="scale"
              labelMode="scale"
              showPlayButton={false}
              onCellHover={onCellHover}
              onCellClick={guitarReady ? onCellClick : undefined}
            >
              {SIX_STRING_HCV_TUNES.map(tune => {
                const stringIdx = VOICING_STRING_NAMES.indexOf(tune as typeof VOICING_STRING_NAMES[number]);
                return (
                  <FretboardString key={tune} tune={tune}>
                    {filteredVoicings.flatMap(v =>
                      v.notes
                        .filter(n => n.stringIdx === stringIdx)
                        .map(n => (
                          <FretboardNote
                            key={`${v.placementId}:${n.fret}`}
                            fret={n.fret}
                            scaleDegree={degreeLabelForSemitone(n.interval)}
                            highlight={hoveredVoicing?.placementId === v.placementId}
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
          Select a chord above to see its voicings on the neck.
        </p>
      )}
    </div>
  );
}
