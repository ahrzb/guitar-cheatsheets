import { unlockAudioContextSync } from '../audio/electricGuitar';
import { useGuitarAudio } from '../audio/useGuitarAudio';

const iconClass = 'h-4 w-4 shrink-0';
const compactIconClass = 'h-3.5 w-3.5 shrink-0';

const btnBase =
  'flex items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 dark:focus-visible:ring-amber-500/50 dark:focus-visible:ring-offset-gray-900';

type PresetId = 'clean' | 'jazz';

const PRESETS: { id: PresetId; title: string; label: string }[] = [
  { id: 'clean', title: 'Clean electric guitar samples', label: 'Clean' },
  { id: 'jazz', title: 'Jazz electric guitar samples', label: 'Jazz' },
];

/** Browser audio locked — enable with a click (Heroicons speaker-x-mark). */
function SpeakerMutedIcon({ className = iconClass }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
      />
    </svg>
  );
}

function ReloadIcon({ className = iconClass }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
      />
    </svg>
  );
}

function LoadingIcon({ className = iconClass }: { className?: string }) {
  return (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

type AudioSidebarControlsProps = {
  /** Collapsed desktop sidebar: compact row of icon buttons. */
  compact: boolean;
};

export default function AudioSidebarControls({ compact }: AudioSidebarControlsProps) {
  const {
    preset,
    setPreset,
    ready,
    loading,
    loadError,
    enableAudio,
    reloadSamples,
    lowMidi,
    highMidi,
  } = useGuitarAudio();

  const onPrimary = () => {
    unlockAudioContextSync();
    if (ready) void reloadSamples();
    else void enableAudio();
  };

  const primaryTitle = loading
    ? 'Loading samples…'
    : ready
      ? `Reload guitar samples from the network (loaded E2–E5, MIDI ${lowMidi}–${highMidi})`
      : 'Enable audio — your browser needs a click before sound can play';

  const primaryAria = loading
    ? 'Loading guitar samples'
    : ready
      ? `Reload guitar samples, loaded range E2 through E5, MIDI ${lowMidi} to ${highMidi}`
      : 'Enable audio';

  const audioActionButton = (
    <button
      type="button"
      onClick={onPrimary}
      disabled={loading}
      title={primaryTitle}
      aria-label={primaryAria}
      className={`${btnBase} flex shrink-0 items-center justify-center self-stretch focus-visible:ring-offset-1 dark:focus-visible:ring-offset-gray-900 ${
        compact ? 'h-7 w-7 rounded-md' : 'rounded-lg px-2 py-2'
      } ${
        ready
          ? 'border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800'
          : 'border border-amber-700/40 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-950/60 dark:text-amber-100 dark:hover:bg-amber-900/50'
      } disabled:opacity-50`}
    >
      {loading ? (
        <LoadingIcon className={compact ? compactIconClass : iconClass} />
      ) : ready ? (
        <ReloadIcon className={compact ? compactIconClass : iconClass} />
      ) : (
        <SpeakerMutedIcon className={compact ? compactIconClass : iconClass} />
      )}
    </button>
  );

  const presetToggle = (
    <div
      className={
        compact
          ? 'flex min-w-0 flex-1 rounded-md border border-gray-200 bg-gray-100/80 p-0.5 dark:border-gray-600 dark:bg-gray-800/80'
          : 'flex min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-100/80 p-0.5 dark:border-gray-600 dark:bg-gray-800/80'
      }
      role="radiogroup"
      aria-label="Guitar tone (clean or jazz)"
    >
      {PRESETS.map(({ id, title, label }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={preset === id}
          aria-label={title}
          title={title}
          onClick={() => setPreset(id)}
          className={`${btnBase} min-w-0 flex-1 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-gray-900 ${
            compact ? 'min-h-7 rounded-sm px-1 py-1' : 'px-2 py-2'
          } ${
            preset === id
              ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:ring-gray-500'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
          }`}
        >
          <span className={`font-medium capitalize ${compact ? 'text-[10px] leading-tight' : 'text-sm'}`}>
            {label}
          </span>
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="flex w-full min-w-0 flex-col items-center gap-1">
        <span className="sr-only">Sound</span>
        <div className="flex w-full min-w-0 max-w-full flex-row items-stretch justify-center gap-1">
          {audioActionButton}
          {presetToggle}
        </div>
        {loadError != null && (
          <p
            className="max-w-[8rem] text-center text-[10px] leading-tight text-red-600 dark:text-red-400"
            role="alert"
          >
            {loadError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h2 className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Sound
      </h2>
      <div className="flex min-w-0 items-stretch gap-1">
        {audioActionButton}
        {presetToggle}
      </div>
      {!ready && (
        <p className="text-[11px] leading-snug text-gray-500 dark:text-gray-400">
          Browsers block sound until you tap the speaker, then pick clean or jazz.
        </p>
      )}
      {loadError != null && (
        <p className="text-xs leading-snug text-red-600 dark:text-red-400" role="alert">
          {loadError}
        </p>
      )}
    </div>
  );
}
