import { useState, useRef, useCallback, useEffect } from 'react';
import { canPlayGuitarPhrase, playGuitarPhrase } from '../../audio/guitarPhrase';
import { PLAY_BPM, PLAY_NOTE_BEATS, PLAY_GAP_BEATS, CHORD_BEATS } from './musicData';
import type { RowData } from './buildChordRows';

// ─── useChordPlayback ─────────────────────────────────────────────────────────

type PlaySeq = Array<{ midi: number; beats: number } | { midis: number[]; beats: number }>;

export type UseChordPlaybackProps = {
  play?:        'arpeggio' | 'chord';
  rows:         RowData[];
  midiMap:      Record<string, number>;
  guitarReady:  boolean;
};

export type UseChordPlaybackResult = {
  canPlay:        boolean;
  handlePlay:     () => void;
  playingRows:    ReadonlySet<number>;
  setPlayingRows: React.Dispatch<React.SetStateAction<ReadonlySet<number>>>;
};

export function useChordPlayback({
  play,
  rows,
  midiMap,
  guitarReady,
}: UseChordPlaybackProps): UseChordPlaybackResult {
  const [playingRows, setPlayingRows] = useState<ReadonlySet<number>>(new Set());
  const playGenRef    = useRef(0);
  const cancelPlayRef = useRef<(() => void) | null>(null);

  // Build playable rows and sequence from current rows/midiMap/play.
  const playableRows: Array<{ midi: number; rowIndex: number }> = [];
  if (play) {
    rows.forEach((row, ri) => {
      const openMidi = midiMap[row.tune];
      if (openMidi === undefined) return;
      const midi = row.isOpen
        ? openMidi
        : row.dots[0] !== undefined
          ? openMidi + row.dots[0].fret
          : null;
      if (midi !== null) playableRows.push({ midi, rowIndex: ri });
    });
  }

  const playSequence: PlaySeq | null = (play && playableRows.length > 0)
    ? play === 'chord'
      ? [{ midis: playableRows.map(r => r.midi), beats: CHORD_BEATS }]
      : [...playableRows].reverse().map(r => ({ midi: r.midi, beats: PLAY_NOTE_BEATS }))
    : null;

  // Keep a ref to latest values so handlePlay doesn't need to be recreated on every render.
  const playStateRef = useRef({ playableRows, playSequence, play });
  playStateRef.current = { playableRows, playSequence, play };

  const canPlay = play !== undefined && guitarReady && playSequence !== null && canPlayGuitarPhrase(playSequence);

  const handlePlay = useCallback(() => {
    const { playSequence: seq, playableRows: prows, play: mode } = playStateRef.current;
    if (!seq || !canPlayGuitarPhrase(seq)) return;
    cancelPlayRef.current?.();
    cancelPlayRef.current = null;
    const gen = ++playGenRef.current;
    setPlayingRows(new Set());

    const arpeggioRowIndices = mode === 'arpeggio'
      ? [...prows].reverse().map(r => r.rowIndex)
      : null;
    const chordRowSet = mode === 'chord'
      ? new Set(prows.map(r => r.rowIndex))
      : null;

    cancelPlayRef.current = playGuitarPhrase({
      bpm: PLAY_BPM,
      sequence: seq,
      gapBeats: PLAY_GAP_BEATS,
      highlight: {
        onAttack: ({ soundIndex }) => {
          if (playGenRef.current !== gen) return;
          if (arpeggioRowIndices) {
            setPlayingRows(new Set([arpeggioRowIndices[soundIndex] ?? -1]));
          } else if (chordRowSet) {
            setPlayingRows(chordRowSet);
          }
        },
        onRelease: () => {
          if (playGenRef.current !== gen) return;
          setPlayingRows(new Set());
        },
      },
    });
  }, []);

  useEffect(() => {
    return () => {
      playGenRef.current += 1;
      cancelPlayRef.current?.();
      cancelPlayRef.current = null;
    };
  }, []);

  return { canPlay, handlePlay, playingRows, setPlayingRows };
}
