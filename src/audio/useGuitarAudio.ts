import { useContext } from 'react';
import { GuitarAudioContext, type GuitarAudioContextValue } from './guitarAudioContext';

export function useGuitarAudio(): GuitarAudioContextValue {
  const ctx = useContext(GuitarAudioContext);
  if (!ctx) throw new Error('useGuitarAudio must be used within AudioProvider');
  return ctx;
}
