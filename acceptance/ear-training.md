# Ear training (melodic dictation)

## ET-01: Page loads with controls
**Steps:** Navigate to `/#/ear`.

**Expected:** Title "Melodic dictation" visible. Tonic combobox, scale selector, BPM input, "New phrase" button are present. Four empty answer slots each show a dash.

**Priority:** P0

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-02: Tonic selector works
**Steps:** In the tonic combobox, type "F" and select "F" from the dropdown.

**Expected:** Key label updates to "F …" reflecting the new tonic. (Phrase generation will use F as tonic.)

**Priority:** P1

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-03: Scale selector changes scale
**Steps:** Change the scale dropdown from "Major" to "Natural minor".

**Expected:** Key label updates to show the new scale name alongside the tonic.

**Priority:** P1

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-04: BPM input clamps values
**Steps:** Set BPM to 120.

**Expected:** Value shows 120. Change to 30 → value clamps to 40. Change to 999 → clamps to 140.

**Priority:** P1

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-05: New phrase button generates phrase
**Steps:** Enable audio. Click "New phrase".

**Expected:** Phrase info appears (note count, beat length). "Play" and "Root" buttons become enabled.

**Priority:** P1

**Automation:** audio-gated

**Test:** ear-training.spec.ts

---

## ET-06: Answer slot selection
**Steps:** Click slot 3.

**Expected:** Slot 3 gets active styling (amber border, ring). Other slots are inactive.

**Priority:** P1

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-07: Undo clears last answer
**Steps:** Fill some answer slots. Click "Undo".

**Expected:** The most recently filled slot reverts to a dash. When no answers exist, the "Undo" button is disabled.

**Priority:** P2

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-08: Clear resets all answers
**Steps:** Fill some answer slots. Click "Clear".

**Expected:** All answer slots reset to dashes. Active slot index resets to slot 1.

**Priority:** P2

**Automation:** automatable

**Test:** ear-training.spec.ts

---

## ET-09: Reveal toggles answer visibility
**Steps:** Generate a phrase. Click "Reveal".

**Expected:** The correct answer text appears (note names). Click "Hide answer" to hide it.

**Priority:** P1

**Automation:** audio-gated

**Test:** ear-training.spec.ts

---

## ET-10: Check button validation
**Steps:** Generate a phrase. Fill fewer than 4 answer slots. Click "Check".

**Expected:** Message "Fill all 4 boxes before checking." appears. "Check" button is disabled when all slots are not filled.

**Priority:** P1

**Automation:** automatable

**Test:** ear-training.spec.ts
