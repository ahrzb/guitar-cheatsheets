# Theme / Preferences

## THEME-01: Theme toggle switches mode
**Steps:** In the sidebar, click the moon/dark icon.

**Expected:** `<html>` element gets class `dark`. Background becomes dark. Click the sun/light icon → `dark` class is removed, light theme returns.

**Priority:** P0

**Automation:** automatable

**Test:** theme.spec.ts

---

## THEME-02: Theme preference persists after reload
**Steps:** Set dark theme. Reload the page.

**Expected:** Page loads in dark mode. localStorage key `guitar-cheatsheets-theme` has value `"dark"`.

**Priority:** P1

**Automation:** automatable

**Test:** theme.spec.ts

---

## THEME-03: System theme preference
**Steps:** Click the system (monitor) icon. Set system `prefers-color-scheme` to dark.

**Expected:** App follows system preference. On reload, theme matches system without a flash of the wrong theme.

**Priority:** P1

**Automation:** automatable (via `page.emulateMedia`)

**Test:** theme.spec.ts

---

## THEME-04: Theme toggle accessibility
**Steps:** Inspect theme buttons in the sidebar.

**Expected:** Each button has `role="radio"` and appropriate `aria-label`. The group has `aria-label="Color theme"`.

**Priority:** P2

**Automation:** automatable

**Test:** theme.spec.ts
