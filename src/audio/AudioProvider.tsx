import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ELECTRIC_GUITAR_HIGH_MIDI,
  ELECTRIC_GUITAR_LOW_MIDI,
  type ElectricGuitarPreset,
  ensureAudioStarted,
  isElectricGuitarReady,
  loadElectricGuitarPreset,
} from './electricGuitar';
import { GuitarAudioContext, type GuitarAudioContextValue } from './guitarAudioContext';

export function AudioProvider({ children }: { children: ReactNode }) {
  const [preset, setPresetState] = useState<ElectricGuitarPreset>('clean');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const presetRef = useRef(preset);
  presetRef.current = preset;

  const prevReadyRef = useRef(false);

  const runLoad = useCallback(async (p: ElectricGuitarPreset) => {
    await ensureAudioStarted();
    await loadElectricGuitarPreset(p);
    const ok = isElectricGuitarReady();
    setReady(ok);
    if (ok) setLoadError(null);
    else setLoadError('Sampler failed to initialize');
  }, []);

  const enableAudio = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setReady(false);
    try {
      await runLoad(presetRef.current);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load guitar samples');
      setReady(false);
    } finally {
      setLoading(false);
    }
  }, [runLoad]);

  const reloadSamples = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      await runLoad(presetRef.current);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load guitar samples');
      setReady(false);
    } finally {
      setLoading(false);
    }
  }, [runLoad]);

  const setPreset = useCallback((p: ElectricGuitarPreset) => {
    setPresetState(p);
  }, []);

  useEffect(() => {
    if (!ready) {
      prevReadyRef.current = false;
      return;
    }
    const justBecameReady = !prevReadyRef.current;
    prevReadyRef.current = true;
    if (justBecameReady) return;

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    loadElectricGuitarPreset(preset)
      .then(() => {
        if (!cancelled) {
          const ok = isElectricGuitarReady();
          setReady(ok);
          if (ok) setLoadError(null);
          else setLoadError('Sampler failed to initialize');
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : 'Failed to load guitar samples');
          setReady(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [preset, ready]);

  const value = useMemo<GuitarAudioContextValue>(
    () => ({
      preset,
      setPreset,
      ready,
      loading,
      loadError,
      enableAudio,
      reloadSamples,
      lowMidi: ELECTRIC_GUITAR_LOW_MIDI,
      highMidi: ELECTRIC_GUITAR_HIGH_MIDI,
    }),
    [preset, setPreset, ready, loading, loadError, enableAudio, reloadSamples],
  );

  return <GuitarAudioContext.Provider value={value}>{children}</GuitarAudioContext.Provider>;
}
