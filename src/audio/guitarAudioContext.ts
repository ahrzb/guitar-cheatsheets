import { createContext } from 'react';
import type { ElectricGuitarPreset } from './electricGuitar';

export type GuitarAudioContextValue = {
  preset: ElectricGuitarPreset;
  setPreset: (p: ElectricGuitarPreset) => void;
  ready: boolean;
  loading: boolean;
  loadError: string | null;
  /** Start Tone + load samples (call from a click handler). */
  enableAudio: () => Promise<void>;
  /** Reload CDN samples for the current preset (e.g. after a network glitch). */
  reloadSamples: () => Promise<void>;
  lowMidi: number;
  highMidi: number;
};

export const GuitarAudioContext = createContext<GuitarAudioContextValue | null>(null);
