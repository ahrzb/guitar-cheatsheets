import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
  type ElectricGuitarPreset,
  ensureAudioStarted,
  isElectricGuitarReady,
  loadElectricGuitarPreset,
  playMelodicMotif,
  playMidiNote,
} from '../audio/electricGuitar';
import {
  EAR_TRAINING_PHRASE_QUARTERS,
  EAR_TRAINING_SCALE_PRESETS,
  type EarTrainingScaleId,
  type MelodicMotif,
  formatMotifAnswer,
  generateScaleMotif,
  midiToNoteLabel,
  midisForScaleOnGuitar,
  motifLengthInBeats,
  motifPitchesMatchMidis,
  earTrainingReferenceMidi,
} from '../audio/melodicMotif';
import DictationSixStringFretboard from '../components/DictationSixStringFretboard';
import TonicSearchCombobox from '../components/TonicSearchCombobox';
import type { FretboardAnswerEntry } from '../utils/dictationSixStringTuning';
import {
  degreeHexForMidi,
  degreeSymbolForMidi,
  intervalToDegreeMap,
} from '../utils/earTrainingDegree';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';

function emptyAnswerSlots(): (FretboardAnswerEntry | null)[] {
  return Array.from({ length: EAR_TRAINING_PHRASE_QUARTERS }, () => null);
}

const DEFAULT_BPM = 72;
const REFERENCE_NOTE_DURATION_SEC = 1.25;

export default function EarTraining() {
  const [audioOn, setAudioOn] = useState(false);
  const [preset, setPreset] = useState<ElectricGuitarPreset>('clean');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [currentMotif, setCurrentMotif] = useState<MelodicMotif | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [answerSlots, setAnswerSlots] = useState<(FretboardAnswerEntry | null)[]>(emptyAnswerSlots);
  const [activeSlotIndex, setActiveSlotIndex] = useState(0);
  const [pitchCheckResult, setPitchCheckResult] = useState<
    'idle' | 'correct' | 'wrong' | 'length_mismatch'
  >('idle');

  const [tonicPc, setTonicPc] = useState(9);
  const [scaleId, setScaleId] = useState<EarTrainingScaleId>('major');

  const activeScale = useMemo(
    () => EAR_TRAINING_SCALE_PRESETS.find((p) => p.id === scaleId) ?? EAR_TRAINING_SCALE_PRESETS[0],
    [scaleId],
  );

  const allowedMidiSet = useMemo(
    () =>
      new Set(
        midisForScaleOnGuitar(tonicPc, [...activeScale.steps], ELECTRIC_GUITAR_LOW_MIDI, ELECTRIC_GUITAR_HIGH_MIDI),
      ),
    [tonicPc, activeScale],
  );

  const referenceMidi = useMemo(
    () => earTrainingReferenceMidi(tonicPc, currentMotif, ELECTRIC_GUITAR_LOW_MIDI, ELECTRIC_GUITAR_HIGH_MIDI),
    [tonicPc, currentMotif],
  );

  const keyLabel = `${PITCH_CLASS_NAMES[tonicPc] ?? '?'} ${activeScale.label}`;

  const intervalToDegree = useMemo(() => intervalToDegreeMap(activeScale.steps), [activeScale.steps]);

  useEffect(() => {
    setCurrentMotif(null);
    setAnswerSlots(emptyAnswerSlots());
    setActiveSlotIndex(0);
    setShowAnswer(false);
    setPitchCheckResult('idle');
  }, [tonicPc, scaleId]);

  const applyPreset = useCallback(
    async (p: ElectricGuitarPreset) => {
      if (!audioOn) return;
      setPreset(p);
      setLoading(true);
      setLoadError(null);
      setReady(false);
      try {
        await loadElectricGuitarPreset(p);
        setReady(isElectricGuitarReady());
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Failed to load guitar samples');
        setReady(false);
      } finally {
        setLoading(false);
      }
    },
    [audioOn],
  );

  const loadWithPreset = useCallback(async (p: ElectricGuitarPreset) => {
    setPreset(p);
    setLoading(true);
    setLoadError(null);
    setReady(false);
    try {
      await ensureAudioStarted();
      setAudioOn(true);
      await loadElectricGuitarPreset(p);
      setReady(isElectricGuitarReady());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load guitar samples');
      setReady(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const newPhrase = useCallback(() => {
    const motif = generateScaleMotif({
      rootPc: tonicPc,
      scaleSteps: [...activeScale.steps],
      maxLeap: 7,
    });
    if (motif.notes.length === 0) return;
    setCurrentMotif(motif);
    setShowAnswer(false);
    setAnswerSlots(emptyAnswerSlots());
    setActiveSlotIndex(0);
    setPitchCheckResult('idle');
  }, [tonicPc, activeScale]);

  const playPhrase = useCallback(() => {
    if (!currentMotif) return;
    playMelodicMotif(currentMotif, bpm);
  }, [currentMotif, bpm]);

  const playReferenceNote = useCallback(() => {
    if (referenceMidi == null) return;
    playMidiNote(referenceMidi, REFERENCE_NOTE_DURATION_SEC);
  }, [referenceMidi]);

  const playFretNote = useCallback((midi: number) => {
    playMidiNote(midi, 0.38);
  }, []);

  const placeAtActiveSlot = useCallback(
    (entry: FretboardAnswerEntry) => {
      setAnswerSlots((prev) => {
        const next = [...prev];
        next[activeSlotIndex] = entry;
        return next;
      });
      setActiveSlotIndex((i) => (i + 1) % EAR_TRAINING_PHRASE_QUARTERS);
      setPitchCheckResult('idle');
    },
    [activeSlotIndex],
  );

  const undoFretAnswer = useCallback(() => {
    setAnswerSlots((prev) => {
      let idx = -1;
      for (let i = EAR_TRAINING_PHRASE_QUARTERS - 1; i >= 0; i--) {
        if (prev[i] != null) {
          idx = i;
          break;
        }
      }
      if (idx < 0) return prev;
      const next = [...prev];
      next[idx] = null;
      queueMicrotask(() => setActiveSlotIndex(idx));
      return next;
    });
    setPitchCheckResult('idle');
  }, []);

  const clearFretAnswer = useCallback(() => {
    setAnswerSlots(emptyAnswerSlots());
    setActiveSlotIndex(0);
    setPitchCheckResult('idle');
  }, []);

  const checkPitchAnswer = useCallback(() => {
    if (!currentMotif) return;
    const midis = answerSlots.map((s) => s?.midi ?? null);
    if (midis.some((m) => m == null)) {
      setPitchCheckResult('length_mismatch');
      return;
    }
    setPitchCheckResult(
      motifPitchesMatchMidis(currentMotif, midis as number[]) ? 'correct' : 'wrong',
    );
  }, [currentMotif, answerSlots]);

  const hasAnyAnswer = answerSlots.some((s) => s != null);
  const allSlotsFilled = answerSlots.every((s) => s != null);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header>
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Melodic dictation
        </h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Pick a key, choose one of the four answer boxes, then tap the neck. Scale tones are color-coded
          by degree. Ctrl-click (⌘-click on Mac) a fret to hear it without filling the answer.
        </p>
      </header>

      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/80 p-4 dark:border-stone-700 dark:bg-stone-950/40">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={() => loadWithPreset(preset)}
            disabled={loading}
            className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
          >
            {audioOn && ready ? 'Reload samples' : 'Enable audio'}
          </button>
          {loading && (
            <span className="text-xs text-stone-500 dark:text-stone-400">Loading…</span>
          )}
          {ready && (
            <span
              className="text-xs text-stone-500 dark:text-stone-400"
              title={`MIDI ${ELECTRIC_GUITAR_LOW_MIDI}–${ELECTRIC_GUITAR_HIGH_MIDI}`}
            >
              Ready · E2–E5
            </span>
          )}
          <fieldset className="ml-auto flex flex-wrap items-center gap-3 border-0 p-0">
            <legend className="sr-only">Tone</legend>
            {(['clean', 'jazz'] as const).map((p) => (
              <label key={p} className="flex cursor-pointer items-center gap-1.5 text-sm text-stone-800 dark:text-stone-200">
                <input
                  type="radio"
                  name="guitar-preset"
                  checked={preset === p}
                  onChange={() => {
                    setPreset(p);
                    if (audioOn) void applyPreset(p);
                  }}
                  className="accent-amber-600"
                />
                <span className="capitalize">{p}</span>
              </label>
            ))}
          </fieldset>
        </div>

        {loadError && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {loadError}
          </p>
        )}

        <div className="flex flex-wrap items-end gap-3 border-t border-stone-200/80 pt-3 dark:border-stone-600/80">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[10px] font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
              Tonic
            </span>
            <TonicSearchCombobox
              value={tonicPc}
              onPick={setTonicPc}
              containerClassName="relative w-[7.5rem]"
              inputAriaLabel="Dictation key — tonic pitch class"
              compact
            />
          </div>
          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
              Scale
            </span>
            <select
              value={scaleId}
              onChange={(e) => setScaleId(e.target.value as EarTrainingScaleId)}
              className="rounded-md border border-stone-300 bg-white py-1.5 pl-2 pr-7 text-sm dark:border-stone-600 dark:bg-stone-950"
              aria-label="Scale type for dictation"
            >
              {EAR_TRAINING_SCALE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
            <span className="whitespace-nowrap text-[10px] font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
              BPM
            </span>
            <input
              type="number"
              min={40}
              max={140}
              value={bpm}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (Number.isFinite(v)) setBpm(Math.min(140, Math.max(40, v)));
              }}
              className="w-14 rounded-md border border-stone-300 bg-white px-2 py-1.5 font-mono text-sm dark:border-stone-600 dark:bg-stone-950"
            />
          </label>
          <p className="min-w-0 flex-1 text-xs text-stone-600 dark:text-stone-400 sm:text-right">
            <span className="font-medium text-stone-800 dark:text-stone-200">{keyLabel}</span>
            {referenceMidi != null && (
              <span className="ml-2 font-mono text-stone-700 dark:text-stone-300">
                root {midiToNoteLabel(referenceMidi)}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!ready}
            onClick={newPhrase}
            className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-40 dark:bg-amber-700 dark:hover:bg-amber-600"
          >
            New phrase
          </button>
          <button
            type="button"
            disabled={!ready || !currentMotif}
            onClick={playPhrase}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 disabled:opacity-40 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
          >
            Play
          </button>
          <button
            type="button"
            disabled={!ready || referenceMidi == null}
            onClick={playReferenceNote}
            title={
              currentMotif?.notes.length
                ? 'Highest tonic in range at or below the phrase’s lowest note'
                : 'Lowest tonic in guitar range'
            }
            className="rounded-lg border border-amber-800/30 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-950 hover:bg-amber-100/80 disabled:opacity-40 dark:border-amber-700/40 dark:bg-amber-950/50 dark:text-amber-100 dark:hover:bg-amber-900/40"
          >
            Root
          </button>
          {currentMotif && (
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {currentMotif.notes.length} notes ·{' '}
              {motifLengthInBeats(currentMotif).toFixed(
                motifLengthInBeats(currentMotif) % 1 === 0 ? 0 : 1,
              )}{' '}
              beats
            </span>
          )}
          <button
            type="button"
            disabled={!currentMotif}
            onClick={() => setShowAnswer((s) => !s)}
            className="ml-auto text-sm text-amber-900 underline decoration-dotted underline-offset-2 hover:text-amber-700 disabled:opacity-40 dark:text-amber-200 dark:hover:text-amber-100"
          >
            {showAnswer ? 'Hide answer' : 'Reveal'}
          </button>
        </div>
        {showAnswer && currentMotif && (
          <p className="font-mono text-sm text-stone-800 dark:text-stone-200">
            {formatMotifAnswer(currentMotif)}
          </p>
        )}

        <div className="border-t border-stone-200/80 pt-3 dark:border-stone-600/80">
          <p className="mb-2 text-xs font-medium text-stone-600 dark:text-stone-400">Your answer</p>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {answerSlots.map((entry, i) => {
              const active = i === activeSlotIndex;
              const hex =
                entry != null ? degreeHexForMidi(tonicPc, entry.midi, intervalToDegree) : null;
              const deg =
                entry != null ? degreeSymbolForMidi(tonicPc, entry.midi, intervalToDegree) : null;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setActiveSlotIndex(i);
                    setPitchCheckResult('idle');
                  }}
                  className={`flex min-h-[5.25rem] flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-center transition-shadow ${
                    active
                      ? 'border-amber-500 shadow-md ring-2 ring-amber-400/60 ring-offset-2 ring-offset-stone-50 dark:ring-offset-stone-950'
                      : 'border-stone-200 dark:border-stone-600'
                  } ${entry == null ? 'bg-stone-50 dark:bg-stone-900/60' : ''}`}
                  style={
                    entry != null && hex
                      ? { backgroundColor: hex, borderColor: hex }
                      : entry != null
                        ? { backgroundColor: '#57534e', borderColor: '#57534e' }
                        : undefined
                  }
                  aria-label={`Answer note ${i + 1}${active ? ', selected' : ''}`}
                  aria-pressed={active}
                >
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wide ${entry != null ? 'text-white/90' : 'text-stone-500 dark:text-stone-400'}`}
                  >
                    {i + 1}
                    {deg != null ? ` · ${deg}` : ''}
                  </span>
                  {entry != null ? (
                    <>
                      <span className="mt-1 font-mono text-base font-bold text-white">
                        {midiToNoteLabel(entry.midi)}
                      </span>
                      <span className="mt-0.5 text-[10px] text-white/85">
                        str {entry.stringNum} · fr {entry.fret}
                      </span>
                    </>
                  ) : (
                    <span className="mt-1 text-lg text-stone-400 dark:text-stone-500">—</span>
                  )}
                </button>
              );
            })}
          </div>

          <DictationSixStringFretboard
            enabled={ready}
            onAnswerAppend={placeAtActiveSlot}
            onPlayMidi={playFretNote}
            allowedMidis={allowedMidiSet}
            tonicPitchClass={tonicPc}
            intervalToDegree={intervalToDegree}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!hasAnyAnswer}
              onClick={undoFretAnswer}
              className="rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm hover:bg-stone-50 disabled:opacity-40 dark:border-stone-600 dark:bg-stone-950 dark:hover:bg-stone-800"
            >
              Undo
            </button>
            <button
              type="button"
              disabled={!hasAnyAnswer}
              onClick={clearFretAnswer}
              className="rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm hover:bg-stone-50 disabled:opacity-40 dark:border-stone-600 dark:bg-stone-950 dark:hover:bg-stone-800"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!currentMotif || !allSlotsFilled}
              onClick={checkPitchAnswer}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-40 dark:bg-emerald-800 dark:hover:bg-emerald-700"
            >
              Check
            </button>
            <p className="min-w-0 flex-1 text-xs text-stone-500 dark:text-stone-400">
              Four quarter notes — match MIDI order. Selected box gets the next tap.
            </p>
          </div>
          {pitchCheckResult === 'correct' && (
            <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Correct — all pitches match.
            </p>
          )}
          {pitchCheckResult === 'wrong' && (
            <p className="mt-2 text-sm font-medium text-amber-800 dark:text-amber-300">
              Some pitches differ. Use Reveal to compare.
            </p>
          )}
          {pitchCheckResult === 'length_mismatch' && currentMotif && (
            <p className="mt-2 text-sm text-stone-700 dark:text-stone-300">
              Fill all {EAR_TRAINING_PHRASE_QUARTERS} boxes before checking.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
