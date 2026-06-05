# Triads page

## TR-01: Chord shape explorer renders
**Steps:** Navigate to `/#/triads`.

**Expected:** Category tabs (Triads, 7th Shells, Power+Add, Clusters) and string set selector (E–A–D, A–D–G, D–G–B, G–B–e) are visible. Default selection shows triad shapes (Major, Minor, Diminished, Augmented, Sus2, Sus4) on G–B–e string set.

**Priority:** P0

**Automation:** automatable

**Test:** triads.spec.ts

---

## TR-02: Switching tabs updates displayed shapes
**Steps:** Click "7th Shells" tab, then click "Clusters" tab.

**Expected:** Displayed chord shape headings update accordingly. 7th Shells shows Dominant 7, Major 7, Minor 7, Minor-Major 7. Clusters shows Major, Minor, Phrygian.

**Priority:** P2

**Automation:** automatable

**Test:** triads.spec.ts

---

## TR-03: Switching string sets updates displayed shapes
**Steps:** With the Triads tab active, click "E–A–D", then "D–G–B".

**Expected:** The fretboard diagrams re-render for the selected string set. Chord type headings that have at least one shape remain visible; any that produce zero movable shapes on that string set are hidden.

**Priority:** P1

**Automation:** automatable

**Test:** triads.spec.ts

---

## TR-04: Augmented triad shows only one shape per string set
**Steps:** With the Triads tab active, select any string set.

**Expected:** The Augmented section is visible and contains exactly one shape card (the three inversions are rotationally identical so the deduplicator collapses them).

**Priority:** P2

**Automation:** automatable

**Test:** triads.spec.ts
