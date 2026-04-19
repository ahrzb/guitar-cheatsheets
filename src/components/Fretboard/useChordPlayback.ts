import { useState, useRef, useCallback, useEffect } from 'react';
import { canPlayGuitarPhrase, playGuitarPhrase } from '../../audio/guitarPhrase';
import { PLAY_BPM, PLAY_NOTE_BEATS, PLAY_GAP_BEATS, CHORD_BEATS } from './musicData';
import type { RowData } from './buildChordRows';

// ─── useChordPlayback ─────────────────────────────────────────────────────────

type PlaySeq = Array<{ midi: number; beats: number } | { midis: number[]; beats: number }>;

export type UseChordPlaybackProps = {
  play?:        'arpeggio' | 'chord' | 'custom';
  rows:         RowData[];
  midiMap:      Record<string, number>;
  guitarReady:  boolean;
};

export type UseChordPlaybackResult = {
  canPlay:           boolean;
  handlePlay:        () => void;
  playingDotKeys:    ReadonlySet<string>;
};

export function useChordPlayback({
  play,
  rows,
  midiMap,
  guitarReady,
}: UseChordPlaybackProps): UseChordPlaybackResult {
  const [playingDotKeys, setPlayingDotKeys] = useState<ReadonlySet<string>>(new Set());
  const playGenRef    = useRef(0);
  const cancelPlayRef = useRef<(() => void) | null>(null);

  // Build playable entries from rows — each entry carries both the MIDI value and its dotKey.
  const playableRows: Array<{ midi: number; dotKey: string }> = [];
  if (play) {
    if (play === 'custom') {
      // Collect all dots with playSeq set, sort by step index.
      const withSeq: Array<{ midi: number; dotKey: string; playSeq: number }> = [];
      rows.forEach((row) => {
        const openMidi = midiMap[row.tune];
        if (openMidi === undefined) return;
        row.dots.forEach((dot) => {
          if (dot.playSeq === null) return;
          withSeq.push({ midi: openMidi + dot.fret, dotKey: dot.dotKey, playSeq: dot.playSeq });
        });
      });
      withSeq.sort((a, b) => a.playSeq - b.playSeq);
      withSeq.forEach(({ midi, dotKey }) => playableRows.push({ midi, dotKey }));
    } else {
      rows.forEach((row) => {
        const openMidi = midiMap[row.tune];
        if (openMidi === undefined) return;
        if (row.isOpen) {
          playableRows.push({ midi: openMidi, dotKey: `${row.tune}:open` });
        } else if (row.dots[0] !== undefined) {
          playableRows.push({ midi: openMidi + row.dots[0].fret, dotKey: row.dots[0].dotKey });
        }
      });
    }
  }

  const playSequence: PlaySeq | null = (play && playableRows.length > 0)
    ? play === 'chord'
      ? [{ midis: playableRows.map(r => r.midi), beats: CHORD_BEATS }]
      : play === 'custom'
        ? playableRows.map(r => ({ midi: r.midi, beats: PLAY_NOTE_BEATS }))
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
    setPlayingDotKeys(new Set());

    // For arpeggio: rows are treble→bass in prows, playback is bass→treble (reversed).
    // For custom: prows is already sorted by playSeq — play in order as-is.
    const sequentialKeys = mode === 'arpeggio'
      ? [...prows].reverse().map(r => r.dotKey)
      : mode === 'custom'
        ? prows.map(r => r.dotKey)
        : null;
    const chordKeySet = mode === 'chord'
      ? new Set(prows.map(r => r.dotKey))
      : null;

    cancelPlayRef.current = playGuitarPhrase({
      bpm: PLAY_BPM,
      sequence: seq,
      gapBeats: PLAY_GAP_BEATS,
      highlight: {
        onAttack: ({ soundIndex }) => {
          if (playGenRef.current !== gen) return;
          if (sequentialKeys) {
            const key = sequentialKeys[soundIndex];
            setPlayingDotKeys(key ? new Set([key]) : new Set());
          } else if (chordKeySet) {
            setPlayingDotKeys(chordKeySet);
          }
        },
        onRelease: () => {
          if (playGenRef.current !== gen) return;
          setPlayingDotKeys(new Set());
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

  return { canPlay, handlePlay, playingDotKeys };
}
