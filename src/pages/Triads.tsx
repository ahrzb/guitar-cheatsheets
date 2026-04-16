import { HorizontalChordView, String as FretString, Note } from '../components/HorizontalChordView';
import type { ReactNode } from 'react';

function TriadExample({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="min-w-0 max-w-full space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">{title}</h2>
      <p className="max-w-prose text-sm text-stone-600 dark:text-stone-400">{description}</p>
      {children}
    </section>
  );
}

export default function Triads() {
  return (
    <div className="w-full min-w-0 max-w-full space-y-10">
      <p className="max-w-prose text-sm text-stone-600 dark:text-stone-400">
        Triad shapes on three strings (treble to bass: e–B–G). Toggle between degree/interval and note name views.
      </p>

      {/* ── Scale mode: tonic + scale known ── */}
      <TriadExample
        title="G major (open G & B) — scale mode"
        description="Tonic and scale known → dots show scale degrees; open strings colored by degree."
      >
        {/* G at fret 3 on e (degree 1), B open (degree 3), G open (degree 1) */}
        <HorizontalChordView tonic="G" scale="major" frets="absolute" lowestFret={0} numFrets={5} play="arpeggio">
          <FretString tune="e">
            <Note scaleDegree="1" />
          </FretString>
          <FretString tune="B" open />
          <FretString tune="G" open />
        </HorizontalChordView>
      </TriadExample>

      {/* ── Scale mode: tonic inferred from note + scaleDegree ── */}
      <TriadExample
        title="C major (compact) — scale mode, tonic inferred"
        description="No explicit tonic prop — tonic is inferred from note=C + scaleDegree=1. Frets inferred from note names."
      >
        {/* Anchor on B string: C fret 1 → tonic inferred. E=fret0 on e, G=fret0 on G. */}
        <HorizontalChordView scale="major" frets="absolute" lowestFret={0} numFrets={4} play="arpeggio">
          <FretString tune="e">
            <Note note="E" />
          </FretString>
          <FretString tune="B">
            <Note note="C" scaleDegree="1" />
          </FretString>
          <FretString tune="G">
            <Note note="G" />
          </FretString>
        </HorizontalChordView>
      </TriadExample>

      {/* ── Chord + scale: both label modes available ── */}
      <TriadExample
        title="A minor (compact) — scale + chord mode"
        description="Both scale and chordQuality set → toggle between scale degrees (1 b3 5 of A minor) and chord degrees (1 b3 5 of Am). They happen to match here; try the Bm example below for a mismatch."
      >
        <HorizontalChordView tonic="A" scale="naturalMinor" chordQuality="minor" numFrets={5} play="chord">
          <FretString tune="e">
            <Note note="E" />
          </FretString>
          <FretString tune="B">
            <Note note="C" />
          </FretString>
          <FretString tune="G">
            <Note note="A" />
          </FretString>
        </HorizontalChordView>
      </TriadExample>

      {/* ── iii chord: chord degrees vs scale degrees ── */}
      <TriadExample
        title="Bm — iii of G major (chord degrees vs scale degrees)"
        description="Same notes (B D F#), two framings. Left: chord degrees within Bm (1, b3, 5). Right: scale degrees within G major (3, 5, 7). Frets are relative to lowestFret=2; note names drive placement."
      >
        <div className="flex flex-wrap gap-6">
          {/* chord degree view */}
          <div className="space-y-1">
            <p className="text-xs font-mono text-gray-500 dark:text-gray-400">chord degrees (Bm)</p>
            <HorizontalChordView tonic="B" chordQuality="minor" numFrets={4}>
              <FretString tune="e">
                <Note note="F#" />
              </FretString>
              <FretString tune="B">
                <Note note="D" />
              </FretString>
              <FretString tune="G">
                <Note note="B" />
              </FretString>
            </HorizontalChordView>
          </div>
          {/* scale degree view */}
          <div className="space-y-1">
            <p className="text-xs font-mono text-gray-500 dark:text-gray-400">scale degrees (G major)</p>
            <HorizontalChordView tonic="G" scale="major" numFrets={4}>
              <FretString tune="e">
                <Note note="F#" />
              </FretString>
              <FretString tune="B">
                <Note note="D" />
              </FretString>
              <FretString tune="G">
                <Note note="B" />
              </FretString>
            </HorizontalChordView>
          </div>
        </div>
      </TriadExample>

      {/* ── Interval mode: fretted, no scale/chord context ── */}
      <TriadExample
        title="Mystery shape — interval mode"
        description="No scale or chord context → no note names known, so frets are specified explicitly (relative to lowestFret=0)."
      >
        <HorizontalChordView numFrets={5}>
          <FretString tune="e">
            <Note fret={0} />
          </FretString>
          <FretString tune="B">
            <Note fret={2} />
          </FretString>
          <FretString tune="G">
            <Note fret={1} />
          </FretString>
        </HorizontalChordView>
      </TriadExample>

      {/* ── Interval mode: open chord, unknown scale ── */}
      <TriadExample
        title="Open Em shape — interval mode"
        description="Open strings only, no scale context → intervals from the low E bass note."
      >
        <HorizontalChordView frets="absolute" lowestFret={0} numFrets={5}>
          <FretString tune="e" open />
          <FretString tune="B" open />
          <FretString tune="G" open />
          <FretString tune="D">
            <Note fret={2} />
          </FretString>
          <FretString tune="A">
            <Note fret={2} />
          </FretString>
          <FretString tune="E" open />
        </HorizontalChordView>
      </TriadExample>

      {/* ── Tuning warps ── */}
      <TriadExample
        title="G–B warp — standard tuning"
        description="Every adjacent string pair in standard tuning is a perfect 4th (5 st) except G–B, which is a major 3rd (4 st). The −1 warp means any shape crossing that boundary must shift 1 fret higher on the B side."
      >
        {/* Open Em: all three strings happen to be open chord tones — clean warp demo */}
        <HorizontalChordView tonic="E" chordQuality="minor" frets="absolute" lowestFret={0} numFrets={4} showWarps>
          <FretString tune="e" open />
          <FretString tune="B" open />
          <FretString tune="G" open />
        </HorizontalChordView>
      </TriadExample>

      <TriadExample
        title="Drop D warp — low string"
        description="In drop D the low string drops from E2 to D2 (−2 st), making the D–A interval a perfect 5th (+2 from P4). The power-chord shape shifts: root + 5th becomes frets 0–0 instead of 0–2."
      >
        {/* D major: root D (open low string) + 5th A (open A string) — both fret 0 */}
        <HorizontalChordView
          tonic="D"
          chordQuality="major"
          frets="absolute"
          lowestFret={0}
          numFrets={5}
          openStringMidis={{ A: 45, D: 38 }}
          showWarps
        >
          <FretString tune="A" open />
          <FretString tune="D" open />
        </HorizontalChordView>
      </TriadExample>
    </div>
  );
}
