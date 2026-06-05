# Audio system

## AUDIO-01: Audio control visible in sidebar
**Steps:** Look at the sidebar bottom.

**Expected:** "Sound" section with a speaker-muted icon button and Clean/Jazz preset toggle is present.

**Priority:** P0

**Automation:** automatable

**Test:** audio.spec.ts

---

## AUDIO-02: Enable audio button states
**Steps:** Observe the audio button before clicking.

**Expected:** Button has `aria-label="Enable audio"` and a speaker-muted icon. (Clicking triggers sample loading, which is audio-gated.)

**Priority:** P1

**Automation:** automatable (initial state)

**Test:** audio.spec.ts

---

## AUDIO-03: Clean/Jazz preset toggle
**Steps:** Click "Jazz" in the preset toggle.

**Expected:** Jazz button becomes `aria-checked="true"` with active styling (white bg). Clean becomes `aria-checked="false"`.

**Priority:** P1

**Automation:** automatable

**Test:** audio.spec.ts

---

## AUDIO-04: Play buttons disabled without audio
**Steps:** Before enabling audio, observe the play button on the Scales page.

**Expected:** The play triangle button has `disabled` attribute or the `opacity-40` class indicating it is not interactive.

**Priority:** P1

**Automation:** automatable

**Test:** audio.spec.ts

---

## AUDIO-05: Play buttons enabled with audio ready
**Steps:** Enable audio. Return to the Scales page.

**Expected:** Play button is enabled (no `disabled` attribute, normal opacity).

**Priority:** P1

**Automation:** audio-gated (requires mocking CDN samples)

**Test:** audio.spec.ts

---

## AUDIO-06: Audio error state
**Steps:** Simulate a sample load failure.

**Expected:** Red error text appears below the Sound section.

**Priority:** P2

**Automation:** requires network mocking

**Test:** audio.spec.ts
