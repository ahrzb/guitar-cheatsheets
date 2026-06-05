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
