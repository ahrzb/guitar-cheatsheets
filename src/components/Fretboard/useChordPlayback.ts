import { useState, useRef, useCallback, useEffect } from 'react';
import { canPlayGuitarPhrase, playGuitarPhrase } from '../../audio/guitarPhrase';
import { ELECTRIC_GUITAR_LOW_MIDI, ELECTRIC_GUITAR_HIGH_MIDI } from '../../audio/electricGuitar';
import { useGuitarAudio } from '../../audio/useGuitarAudio';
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
  handlePlayChord:   (scaleDegrees: string[]) => void;
  handlePlayFrets:   (fretsToPlay: Array<{ tune: string; fret: number }>) => void;
  playingDotKeys:    ReadonlySet<string>;
};

export function useChordPlayback({
  play,
  rows,
  midiMap,
  guitarReady,
}: UseChordPlaybackProps): UseChordPlaybackResult {
  const { enableAudio, loading: audioLoading } = useGuitarAudio();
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

  // Keep a ref to latest values so handlePlay / handlePlayChord don't need to be
  // recreated on every render.
  const playStateRef = useRef({ playableRows, playSequence, play, rows, midiMap });
  useEffect(() => {
    playStateRef.current = { playableRows, playSequence, play, rows, midiMap };
  });

  const canPlay = play !== undefined && guitarReady && playSequence !== null && canPlayGuitarPhrase(playSequence);

  const handlePlay = useCallback(() => {
    if (!guitarReady && !audioLoading) { void enableAudio(); return; }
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
  }, [guitarReady, audioLoading, enableAudio]);

  /**
   * Arpeggiate a chord defined by scale degree labels (e.g. ['1','3','5']).
   * Finds all matching non-secondary dots on the fretboard, deduplicates by
   * pitch class (keeping the lowest occurrence), then plays them ascending.
   * Highlights every dot sharing the same pitch class when each step sounds.
   */
  const handlePlayChord = useCallback((scaleDegrees: string[]) => {
    if (!guitarReady && !audioLoading) { void enableAudio(); return; }
    const { rows: currentRows, midiMap: currentMidiMap } = playStateRef.current;
    const degreeSet = new Set(scaleDegrees);

    // Collect all matching dots
    const all: Array<{ midi: number; dotKey: string; pc: number }> = [];
    currentRows.forEach((row) => {
      const openMidi = currentMidiMap[row.tune];
      if (openMidi === undefined) return;
      row.dots.forEach((dot) => {
        if (!dot.secondary && dot.scaleDeg && degreeSet.has(dot.scaleDeg)) {
          const midi = openMidi + dot.fret;
          // Skip notes outside the sampled guitar range — out-of-range notes make
          // canPlayGuitarPhrase return false and block the whole sequence.
          if (midi < ELECTRIC_GUITAR_LOW_MIDI || midi > ELECTRIC_GUITAR_HIGH_MIDI) return;
          all.push({ midi, dotKey: dot.dotKey, pc: ((midi % 12) + 12) % 12 });
        }
      });
    });

    if (all.length === 0) return;

    // Sort ascending by pitch
    all.sort((a, b) => a.midi - b.midi);

    // One occurrence per pitch class (lowest fret / pitch)
    const seenPc = new Set<number>();
    const unique = all.filter(({ pc }) => {
      if (seenPc.has(pc)) return false;
      seenPc.add(pc);
      return true;
    });

    const seq: PlaySeq = unique.map(({ midi }) => ({ midi, beats: PLAY_NOTE_BEATS }));
    if (!canPlayGuitarPhrase(seq)) return;

    cancelPlayRef.current?.();
    cancelPlayRef.current = null;
    const gen = ++playGenRef.current;
    setPlayingDotKeys(new Set());

    cancelPlayRef.current = playGuitarPhrase({
      bpm: PLAY_BPM,
      sequence: seq,
      gapBeats: PLAY_GAP_BEATS,
      highlight: {
        onAttack: ({ soundIndex }) => {
          if (playGenRef.current !== gen) return;
          const { pc } = unique[soundIndex]!;
          // Highlight every dot sharing this pitch class
          setPlayingDotKeys(
            new Set(all.filter((n) => n.pc === pc).map((n) => n.dotKey)),
          );
        },
        onRelease: () => {
          if (playGenRef.current !== gen) return;
          setPlayingDotKeys(new Set());
        },
      },
    });
  }, [guitarReady, audioLoading, enableAudio]);

  /**
   * Arpeggiate specific (tune, fret) positions on the fretboard.
   * Used by the Chords page to play a specific voicing cluster.
   */
  const handlePlayFrets = useCallback((fretsToPlay: Array<{ tune: string; fret: number }>) => {
    if (!guitarReady && !audioLoading) { void enableAudio(); return; }
    const { rows: currentRows, midiMap: currentMidiMap } = playStateRef.current;
    const targetKeys = new Set(fretsToPlay.map(f => `${f.tune}:${f.fret}`));

    const all: Array<{ midi: number; dotKey: string; pc: number }> = [];
    currentRows.forEach((row) => {
      const openMidi = currentMidiMap[row.tune];
      if (openMidi === undefined) return;
      row.dots.forEach((dot) => {
        if (!dot.secondary && targetKeys.has(dot.dotKey)) {
          const midi = openMidi + dot.fret;
          if (midi < ELECTRIC_GUITAR_LOW_MIDI || midi > ELECTRIC_GUITAR_HIGH_MIDI) return;
          all.push({ midi, dotKey: dot.dotKey, pc: ((midi % 12) + 12) % 12 });
        }
      });
    });

    if (all.length === 0) return;
    all.sort((a, b) => a.midi - b.midi);

    const seenPc = new Set<number>();
    const unique = all.filter(({ pc }) => {
      if (seenPc.has(pc)) return false;
      seenPc.add(pc);
      return true;
    });

    const seq: PlaySeq = unique.map(({ midi }) => ({ midi, beats: PLAY_NOTE_BEATS }));
    if (!canPlayGuitarPhrase(seq)) return;

    cancelPlayRef.current?.();
    cancelPlayRef.current = null;
    const gen = ++playGenRef.current;
    setPlayingDotKeys(new Set());

    cancelPlayRef.current = playGuitarPhrase({
      bpm: PLAY_BPM,
      sequence: seq,
      gapBeats: PLAY_GAP_BEATS,
      highlight: {
        onAttack: ({ soundIndex }) => {
          if (playGenRef.current !== gen) return;
          const { pc } = unique[soundIndex]!;
          setPlayingDotKeys(new Set(all.filter(n => n.pc === pc).map(n => n.dotKey)));
        },
        onRelease: () => {
          if (playGenRef.current !== gen) return;
          setPlayingDotKeys(new Set());
        },
      },
    });
  }, [guitarReady, audioLoading, enableAudio]);

  useEffect(() => {
    return () => {
      playGenRef.current += 1;
      cancelPlayRef.current?.();
      cancelPlayRef.current = null;
    };
  }, []);

  return { canPlay, handlePlay, handlePlayChord, handlePlayFrets, playingDotKeys };
}
