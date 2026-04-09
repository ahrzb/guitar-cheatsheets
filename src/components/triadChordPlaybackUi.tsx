import { useMemo, useState } from 'react';
import {
  canPlayGuitarPhrase,
  type GuitarPhraseSequence,
  type PlayGuitarPhraseHighlight,
} from '../audio/guitarPhrase';
import { unlockAudioContextSync } from '../audio/electricGuitar';
import type { AdgTriadShape } from '../types/chordDiagram';
import { triadPlaybackStepsLowStringFirst } from '../utils/triadChordPlayback';

const TRIAD_CHORD_BEATS = 0.55;
const TRIAD_ARP_NOTE_BEATS = 0.38;

export type TriadChordPlaybackControls = {
  playChord: () => void;
  playArp: () => void;
  canChord: boolean;
  canArp: boolean;
  chordDisabledTitle: string;
  arpDisabledTitle: string;
  playingStringIndices: readonly number[] | null;
};

export function useTriadChordPlayback(
  chord: AdgTriadShape,
  guitarReady: boolean,
  scheduleTriadPhrase: (
    sequence: GuitarPhraseSequence,
    highlight?: PlayGuitarPhraseHighlight,
  ) => void,
): TriadChordPlaybackControls {
  const [playingStringIndices, setPlayingStringIndices] = useState<readonly number[] | null>(
    null,
  );

  const steps = useMemo(() => triadPlaybackStepsLowStringFirst(chord), [chord]);
  const midis = useMemo(() => (steps == null ? null : steps.map((s) => s.midi)), [steps]);

  const chordSequence = useMemo(() => {
    if (midis == null) return null;
    return [{ midis, beats: TRIAD_CHORD_BEATS }] as const;
  }, [midis]);

  const arpSequence = useMemo(() => {
    if (steps == null) return null;
    return steps.map((s) => ({ midi: s.midi, beats: TRIAD_ARP_NOTE_BEATS }));
  }, [steps]);

  const allStringIndices = useMemo(
    () => (steps == null ? null : steps.map((s) => s.stringIdx)),
    [steps],
  );

  const chordPlayable =
    chordSequence != null && canPlayGuitarPhrase(chordSequence);
  const arpPlayable = arpSequence != null && canPlayGuitarPhrase(arpSequence);

  const canChord = guitarReady && chordPlayable;
  const canArp = guitarReady && arpPlayable;

  const audioMsg = 'Enable guitar audio in the sidebar first';
  const rangeMsg =
    'This voicing cannot be shifted into the sampled guitar range';

  const chordDisabledTitle = !guitarReady
    ? audioMsg
    : !chordPlayable
      ? rangeMsg
      : '';
  const arpDisabledTitle = !guitarReady
    ? audioMsg
    : !arpPlayable
      ? rangeMsg
      : '';

  const playChord = () => {
    if (chordSequence == null || !canChord || allStringIndices == null) return;
    unlockAudioContextSync();
    scheduleTriadPhrase(chordSequence, {
      onAttack: () => setPlayingStringIndices(allStringIndices),
      onRelease: () => setPlayingStringIndices(null),
    });
  };

  const playArp = () => {
    if (arpSequence == null || !canArp || steps == null) return;
    unlockAudioContextSync();
    scheduleTriadPhrase(arpSequence, {
      onAttack: ({ soundIndex }) => {
        const st = steps[soundIndex];
        setPlayingStringIndices(st != null ? [st.stringIdx] : null);
      },
      onRelease: () => setPlayingStringIndices(null),
    });
  };

  return {
    playChord,
    playArp,
    canChord,
    canArp,
    chordDisabledTitle,
    arpDisabledTitle,
    playingStringIndices,
  };
}

const linkBtn =
  'inline cursor-pointer border-0 bg-transparent p-0 font-sans text-[11px] font-medium text-indigo-600 underline decoration-indigo-400/70 underline-offset-2 hover:text-indigo-800 hover:decoration-indigo-600 disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline dark:text-indigo-400 dark:decoration-indigo-500/60 dark:hover:text-indigo-300 dark:disabled:text-gray-600';

export function TriadPlaybackInline(
  pb: TriadChordPlaybackControls & {
    /** When false, omit leading ` · ` (e.g. play/arp on their own line below the caption). */
    leadWithSeparator?: boolean;
  },
) {
  const {
    playChord,
    playArp,
    canChord,
    canArp,
    chordDisabledTitle,
    arpDisabledTitle,
    leadWithSeparator = true,
  } = pb;
  return (
    <>
      {leadWithSeparator ? (
        <span className="text-gray-400 dark:text-gray-600"> · </span>
      ) : null}
      <button
        type="button"
        className={linkBtn}
        disabled={!canChord}
        onClick={playChord}
        title={canChord ? 'Play chord' : chordDisabledTitle}
        aria-label={canChord ? 'Play chord' : chordDisabledTitle}
      >
        play
      </button>
      <span className="text-gray-400 dark:text-gray-600"> · </span>
      <button
        type="button"
        className={linkBtn}
        disabled={!canArp}
        onClick={playArp}
        title={canArp ? 'Arpeggio: low string to high string' : arpDisabledTitle}
        aria-label={canArp ? 'Play arpeggio from low string to high string' : arpDisabledTitle}
      >
        arp
      </button>
    </>
  );
}
