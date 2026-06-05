# Navigation & layout

## NAV-01: Default route redirects to Scales
**Steps:** Navigate to `/#/`

**Expected:** URL becomes `/#/scales`, page content is the Scales page (fretboard, degree strip, two-string patterns heading visible)

**Priority:** P0

**Automation:** automatable

**Test:** navigation.spec.ts

---

## NAV-02: Nav links switch pages
**Steps:** Click "Chords" → click "Ear" → click "Scales"

**Expected:** Each click navigates to the correct route (`/#/chords`, `/#/ear`, `/#/scales`); the active nav item has `bg-gray-900` active styling

**Priority:** P0

**Automation:** automatable

**Test:** navigation.spec.ts

---

## NAV-03: Mobile sidebar collapse/expand
**Steps:** Set viewport to 375×812. Page loads with sidebar collapsed. Tap the ▲ button.

**Expected:** Sidebar opens showing nav labels, theme toggle, audio controls. Tap ▼ closes it.

**Priority:** P1

**Automation:** automatable

**Test:** navigation.spec.ts

---

## NAV-04: Desktop sidebar collapse
**Steps:** Set viewport ≥ 768px wide. Click the ← collapse button.

**Expected:** Sidebar width shrinks to ~48px, only nav icons visible. Click → to expand.

**Priority:** P1

**Automation:** automatable

**Test:** navigation.spec.ts

---

## NAV-05: Active nav item visual indicator
**Steps:** Navigate to each page.

**Expected:** The current page's nav link has active styling (dark bg, amber ring on dark mode).

**Priority:** P2

**Automation:** automatable

**Test:** navigation.spec.ts

---

## NAV-06: Unknown route
**Steps:** Navigate to `/#/nonexistent`.

**Expected:** App does not crash; redirects to `/scales`.

**Priority:** P2

**Automation:** automatable

**Test:** navigation.spec.ts
