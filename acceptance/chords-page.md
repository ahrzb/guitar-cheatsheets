# Chords page

## CH-01: Tonic picker works
**Steps:** Navigate to `/#/chords`. Click "D".

**Expected:** D button gets active styling (dark background, white text). Previously selected tonic (if any) becomes inactive.

**Priority:** P0

**Automation:** automatable

**Test:** chords.spec.ts

---

## CH-02: Quality selection shows fretboard
**Steps:** Select a tonic. Click a quality button, e.g. "m7".

**Expected:** The quality button gets active styling. A fretboard appears below with voicing dots for the selected chord.

**Priority:** P0

**Automation:** automatable

**Test:** chords.spec.ts

---

## CH-03: No quality selected → prompt message
**Steps:** Load the chords page without selecting a quality.

**Expected:** Message "Select a chord quality above to see its voicings on the neck." is visible. No fretboard is rendered.

**Priority:** P1

**Automation:** automatable

**Test:** chords.spec.ts

---

## CH-04: String count filter
**Steps:** Select a quality (e.g. "maj7"). Click "All".

**Expected:** Fretboard shows all voicings (both 3- and 4-string). Click "4 strings" → only 4-string voicings remain. Click "3 strings" → only 3-string voicings.

**Priority:** P1

**Automation:** automatable

**Test:** chords.spec.ts

---

## CH-05: Label view toggle
**Steps:** Select a quality. Click "Notes".

**Expected:** Fretboard dot labels switch from interval numbers to note names. Click "Intervals" to revert.

**Priority:** P1

**Automation:** automatable

**Test:** chords.spec.ts

---

## CH-06: Empty voicings state
**Steps:** Select a quality with limited voicings and filter to a combination that yields no results.

**Expected:** Message "No voicings found for this filter." appears.

**Priority:** P2

**Automation:** automatable

**Test:** chords.spec.ts

---

## CH-07: Tonic change updates voicings
**Steps:** Select "maj7" with tonic "A". Change tonic to "C".

**Expected:** Fretboard updates to show Cmaj7 voicings. Chord label changes from "AΔ7" to "CΔ7".

**Priority:** P1

**Automation:** automatable

**Test:** chords.spec.ts
