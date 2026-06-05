# Keyboard shortcuts

## KB-01: Shift+/ opens hotkeys help (global)
**Steps:** From any page, press `Shift`+`/`.

**Expected:** Navigates to `/#/help/hotkeys`. Page shows the keyboard shortcut reference.

**Priority:** P1

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-02: Shift+/ on hotkeys page goes back
**Steps:** On the hotkeys page, press `Shift`+`/` again.

**Expected:** Navigates back to the previous page.

**Priority:** P1

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-03: Ctrl+K opens scale search (Scales page)
**Steps:** On the Scales page, press `Ctrl`+`K`.

**Expected:** Scale search dropdown opens, search input is focused.

**Priority:** P1

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-04: Arrow keys transpose key (Scales page)
**Steps:** On the Scales page, press `←`.

**Expected:** Key transposes down one semitone. Pitch row updates. Press `→` to transpose up.

**Priority:** P1

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-05: Arrow up/down rotates mode (Scales page)
**Steps:** On the Scales page, press `↓`.

**Expected:** Mode rotates to the next degree pattern. Press `↑` to go back to the previous mode.

**Priority:** P1

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-06: Space toggles label mode (Scales page)
**Steps:** On the Scales page, press `Space`.

**Expected:** Fretboard labels toggle between degrees and note names. (Shortcut does not fire when focus is in a text field.)

**Priority:** P1

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-07: Ctrl+arrows for parallel mode (Scales page)
**Steps:** On the Scales page, press `Ctrl`+`→`.

**Expected:** Parallel mode rotates: same highlighted pitches on the fretboard, new root spelling. Press `Ctrl`+`←` to go back.

**Priority:** P2

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts

---

## KB-08: Keyboard shortcuts blocked in text fields
**Steps:** Focus a text input on the Scales page (scale search or similar). Press `←`.

**Expected:** Key does not transpose; normal text field cursor movement occurs.

**Priority:** P2

**Automation:** automatable

**Test:** keyboard-shortcuts.spec.ts
