# Scales page

## SC-01: Default scale loads
**Steps:** Navigate to `/#/scales`

**Expected:** Scale search shows "Major"; degree strip highlights 1 2 3 4 5 6 7 of C major; fretboard renders with green degree dots on C major notes; two-string patterns section heading is visible

**Priority:** P0

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-02: Scale search opens and filters
**Steps:** Click scale search trigger. Type "dorian".

**Expected:** Dropdown opens showing filtered results matching "dorian". Selecting "Dorian" updates the fretboard, degree strip, and two-string patterns to reflect the Dorian mode.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-03: Scale search with tonic prefix
**Steps:** Open scale search. Type "F#m".

**Expected:** Search parses F# as tonic and "m" as minor. A tonic-hint appears ("Root → F#"). Selecting a result sets both tonic and scale.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-04: Degree chip toggle (active ↔ context ↔ off)
**Steps:** On C major, click the "3" degree chip.

**Expected:** 3 transitions: emerald (active) → slate (context) → hidden (off). Each click updates the fretboard dots accordingly. The root (1) is locked and cannot be toggled.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-05: Label mode toggle: degrees ↔ note names
**Steps:** Click "Notes" on the label toggle.

**Expected:** Fretboard labels change from scale degrees ("1", "2", "♭3", …) to note names ("C", "D", "Eb", …). Click "Degrees" to revert.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-06: Key transpose via chevron buttons
**Steps:** Click the right key-chevron button (next to the pitch row).

**Expected:** Tonic shifts up one semitone; note names in the pitch row shift; fretboard dots move to the correct notes for the new key.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-07: Mode rotation (same root)
**Steps:** Click the right mode-chevron (arc icon above the degree strip).

**Expected:** Degree pattern rotates to the next mode under the same root. The pitch row stays the same (same notes on fretboard). The scale search may update to reflect the new mode.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-08: Parallel mode rotation (same pitches, new root)
**Steps:** Click the right parallel-mode chevron (circular arrow, violet).

**Expected:** The same fretboard dots remain highlighted; the root note name changes (new root spelling); degree strip updates to the new root's perspective.

**Priority:** P2

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-09: Two-string patterns render for diatonic scale
**Steps:** Navigate to scales with default Major.

**Expected:** "Two-string patterns" section appears with 7 pattern boxes (one per diatonic mode). Each box is a small fretboard showing degree dots.

**Priority:** P0

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-10: Two-string patterns sort toggle
**Steps:** Click "By pitch" on the sort toggle.

**Expected:** Pattern boxes reorder by sounding pitch of the bottom-left note. Click "By degree" to revert to degree order.

**Priority:** P2

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-11: Pentatonic scale → pentatonic two-string patterns
**Steps:** Search and select a pentatonic scale (e.g. "Major Pentatonic").

**Expected:** Two-string patterns section shows 5 pattern boxes in the pentatonic layout.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-12: Non-diatonic/non-pentatonic scale → no two-string patterns
**Steps:** Select a scale that is neither diatonic nor pentatonic (e.g. "Whole Tone").

**Expected:** Two-string patterns section is absent from the page.

**Priority:** P1

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-13: Play arpeggio button
**Steps:** Observe the play triangle button.

**Expected:** Button exists with `aria-label="Play scale arpeggio"`. It is enabled when audio is ready, disabled when not.

**Priority:** P1

**Automation:** automatable (state check), audio-gated (playback)

**Test:** scales.spec.ts

---

## SC-14: Fretboard renders dots per string
**Steps:** On C major default, inspect each string on the fretboard.

**Expected:** All 7 strings show dots at frets where scale degrees fall. The root (C) on each string has a distinct amber-ring visual.

**Priority:** P0

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-15: Chord quality row in degree picker
**Steps:** On C major, observe the third row below the degree strip.

**Expected:** Roman numeral chord labels appear: I, ii, iii, IV, V, vi, vii° for each scale degree that forms a triad.

**Priority:** P2

**Automation:** automatable

**Test:** scales.spec.ts

---

## SC-16: Pick key from pitch row
**Steps:** In the pitch row, click "G" (the note a perfect 5th above C).

**Expected:** Key transposes so G becomes the new root. The scale pattern (major) stays the same. The tonic label updates.

**Priority:** P2

**Automation:** automatable

**Test:** scales.spec.ts
