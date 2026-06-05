import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Fretboard, Note as FretboardNote, String as FretboardString, type FretboardHandle } from '../components/Fretboard';
import ChordSearchCombobox, { type ChordSearchComboboxHandle } from '../components/ChordSearchCombobox';
import ChordDegreePicker from '../components/ChordDegreePicker';
import FretboardLabelModeToggle from '../components/FretboardLabelModeToggle';
import { PITCH_CLASS_NAMES } from '../utils/noteLabel';
import { FLAT_CHORD_OPTIONS, chordOptionByValue, resolveChordKey } from '../data/chordCatalog';
import { noteToSlug, slugToPc, stepsToParam, paramToSteps } from '../utils/urlState';
import { VOICING_OPEN_MIDIS, SIX_STRING_HCV_TUNES } from '../utils/voicingEnumerator';

// Default: A minor
const DEFAULT_TONIC  = 9;            // A
const DEFAULT_STEPS  = [0, 3, 7];    // minor triad

export default function Chords() {
  const { quality: qualitySlug, root: rootSlug } = useParams<{ quality?: string; root?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [tonicPitchClass, setTonicPitchClass] = useState(() => slugToPc(rootSlug ?? '') ?? DEFAULT_TONIC);
  const [activeIntervals, setActiveIntervals] = useState<ReadonlySet<number>>(() => {
    if (qualitySlug === 'custom') {
      const stepsParam = searchParams.get('steps');
      return stepsParam ? paramToSteps(stepsParam) : new Set(DEFAULT_STEPS);
    }
    if (qualitySlug) {
      const opt = chordOptionByValue.get(qualitySlug);
      if (opt) return new Set(opt.steps);
    }
    return new Set(DEFAULT_STEPS);
  });
  const [labelKind, setLabelKind]              = useState<'degrees' | 'notes'>('degrees');

  const fretboardRef = useRef<FretboardHandle>(null);
  const comboboxRef  = useRef<ChordSearchComboboxHandle>(null);

  // ── Derived ──────────────────────────────────────────────────────────────

  const resolvedKey = useMemo(() => resolveChordKey(activeIntervals), [activeIntervals]);
  const rootName    = PITCH_CLASS_NAMES[tonicPitchClass] ?? 'A';

  // ── Handlers ─────────────────────────────────────────────────────────────

  const onChordPick = useCallback((value: string, rootPc?: number) => {
    const opt = chordOptionByValue.get(value);
    if (opt) setActiveIntervals(new Set(opt.steps));
    if (rootPc !== undefined) setTonicPitchClass(rootPc);
  }, []);

  const onToggleStep = useCallback((st: number) => {
    if (st === 0) return;
    setActiveIntervals(prev => {
      const next = new Set(prev);
      if (next.has(st)) next.delete(st);
      else next.add(st);
      return next;
    });
  }, []);

  const onTransposeKey = useCallback((dir: 1 | -1) => {
    setTonicPitchClass(t => (t + dir + 1200) % 12);
  }, []);

  const onPickRoot = useCallback((pc: number) => {
    setTonicPitchClass(pc);
  }, []);

  // ── URL sync ──────────────────────────────────────────────────────────────

  useEffect(() => {
    const rootNoteSlug = noteToSlug(PITCH_CLASS_NAMES[tonicPitchClass] ?? 'A');
    if (resolvedKey === null) {
      navigate(`/chords/custom/${rootNoteSlug}?steps=${stepsToParam(activeIntervals)}`, { replace: true });
    } else {
      navigate(`/chords/${resolvedKey}/${rootNoteSlug}`, { replace: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tonicPitchClass, resolvedKey, activeIntervals]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────

  const actionsRef = useRef({ onTransposeKey });
  useEffect(() => { actionsRef.current = { onTransposeKey }; }, [onTransposeKey]);

  useEffect(() => {
    const isTextField = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.isContentEditable) return true;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isTextField(e.target)) return;

      const mod = e.ctrlKey || e.metaKey;

      if (mod && (e.code === 'KeyK' || e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        comboboxRef.current?.focusPicker();
        return;
      }

      if (mod || e.altKey) return;

      const arrowLeft  = e.key === 'ArrowLeft'  || e.code === 'ArrowLeft';
      const arrowRight = e.key === 'ArrowRight' || e.code === 'ArrowRight';

      if (arrowLeft)  { e.preventDefault(); actionsRef.current.onTransposeKey(-1); return; }
      if (arrowRight) { e.preventDefault(); actionsRef.current.onTransposeKey(1);  return; }

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setLabelKind(k => k === 'degrees' ? 'notes' : 'degrees');
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">

      {/* ── Combobox + degree picker (grouped like the scales page) ── */}
      <div className="flex w-full min-w-0 flex-col gap-2">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-[12rem]">
            <ChordSearchCombobox
              ref={comboboxRef}
              value={resolvedKey}
              rootName={rootName}
              options={FLAT_CHORD_OPTIONS}
              onPick={onChordPick}
            />
          </div>
          <FretboardLabelModeToggle variant="minimal" value={labelKind} onChange={setLabelKind} />
        </div>
        <ChordDegreePicker
          activeSteps={activeIntervals}
          onToggleStep={onToggleStep}
          onTransposeKey={onTransposeKey}
          onPickRoot={onPickRoot}
          tonicPitchClass={tonicPitchClass}
        />
      </div>

      {/* ── Fretboard ── */}
      <section aria-label={rootName + (chordOptionByValue.get(resolvedKey ?? '')?.suffix ?? '') + ' chord tones on fretboard'}>
        <Fretboard
          ref={fretboardRef}
          fluid
          frets="absolute"
          numFrets={24}
          openStringMidis={VOICING_OPEN_MIDIS}
          tonic={rootName}
          colorMode="interval"
          labelMode={labelKind === 'notes' ? 'pitch' : 'interval'}
          showPlayButton={false}
          showGhostPreview={false}
          clickToPlay
        >
          {SIX_STRING_HCV_TUNES.map(tune => {
            const openMidi     = VOICING_OPEN_MIDIS[tune] ?? 0;
            const openPc       = openMidi % 12;
            const openInterval = ((openPc - tonicPitchClass) % 12 + 12) % 12;
            const openIsInChord = activeIntervals.has(openInterval);
            return (
              <FretboardString key={tune} tune={tune} open={openIsInChord}>
                {Array.from({ length: 24 }, (_, i) => {
                  const fret     = i + 1;
                  const notePc   = (openPc + fret) % 12;
                  const interval = ((notePc - tonicPitchClass) % 12 + 12) % 12;
                  if (!activeIntervals.has(interval)) return null;
                  return <FretboardNote key={fret} fret={fret} />;
                })}
              </FretboardString>
            );
          })}
        </Fretboard>
      </section>

    </div>
  );
}
