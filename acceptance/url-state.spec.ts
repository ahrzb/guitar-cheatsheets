/**
 * URL-state acceptance tests.
 * Verifies that deep-linking, bookmark preservation, and state→URL sync work
 * correctly across all four pages.
 */

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort());
});

// ─── Scales ──────────────────────────────────────────────────────────────────

// URL-SC-01: Deep-link to a named scale + tonic
test('URL-SC-01: /scales/minor/e loads E minor (Aeolian)', async ({ page }) => {
  await page.goto('/#/scales/minor/e');
  // Combobox trigger should show the scale name
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Aeolian/);
});

// URL-SC-02: Deep-link with friendly alias — "major" resolves to Ionian
test('URL-SC-02: /scales/major/c loads C Ionian', async ({ page }) => {
  await page.goto('/#/scales/major/c');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Ionian/);
});

// URL-SC-03: Deep-link with technical ID still works
test('URL-SC-03: /scales/dorian/a loads A Dorian', async ({ page }) => {
  await page.goto('/#/scales/dorian/a');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Dorian/);
});

// URL-SC-04: Deep-link with sharp tonic slug
test('URL-SC-04: /scales/minor/fs loads F# minor', async ({ page }) => {
  await page.goto('/#/scales/minor/fs');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Aeolian/);
  // Tonic row shows F# — degree picker labels include "F#" when in notes mode
  // Verify URL contains the correct tonic slug
  await expect(page).toHaveURL(/#\/scales\/minor\/fs/);
});

// URL-SC-05: Changing tonic updates URL
test('URL-SC-05: Transposing tonic updates the URL', async ({ page }) => {
  await page.goto('/#/scales/minor/a');
  await expect(page).toHaveURL(/#\/scales\/minor\/a/);

  // Press → to transpose up (A → Bb)
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#\/scales\/minor\/bb/);
});

// URL-SC-06: Changing scale updates URL
test('URL-SC-06: Picking a different scale updates the URL', async ({ page }) => {
  await page.goto('/#/scales/minor/a');

  // Open combobox and pick Dorian
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#scale-search-filter').fill('dorian');
  await page.getByRole('option', { name: 'Dorian', exact: true }).click();

  await expect(page).toHaveURL(/#\/scales\/dorian\/a/);
});

// URL-SC-07: Fallback — bare /scales route loads default
test('URL-SC-07: /scales (no params) loads with default scale', async ({ page }) => {
  await page.goto('/#/scales');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toBeVisible();
  // URL should now contain a scale and tonic (synced by effect)
  await expect(page).toHaveURL(/#\/scales\/.+\/.+/);
});

// URL-SC-08: Custom interval set encodes steps in URL
test('URL-SC-08: Toggling a degree into custom state uses /scales/custom URL', async ({ page }) => {
  await page.goto('/#/scales/major/c');

  // Click the 2nd degree (step=2, label "2") to cycle it off the active set → context → off
  // First click → context, second click → off → now it's custom
  const deg2 = page.locator('button[aria-label*="2 (D)"]');
  await deg2.click(); // active → context
  await deg2.click(); // context → off

  // URL should switch to /scales/custom/...
  await expect(page).toHaveURL(/#\/scales\/custom\/.+/);
  // Steps param should be present
  await expect(page).toHaveURL(/steps=/);
});

// URL-SC-09: Refreshing preserves state
test('URL-SC-09: Refreshing /scales/dorian/g restores Dorian in G', async ({ page }) => {
  await page.goto('/#/scales/dorian/g');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Dorian/);

  await page.reload();
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Dorian/);
  await expect(page).toHaveURL(/#\/scales\/dorian\/g/);
});

// ─── Chords ──────────────────────────────────────────────────────────────────

// URL-CH-01: Deep-link to a chord quality + root
test('URL-CH-01: /chords/min7/a loads A minor 7th', async ({ page }) => {
  await page.goto('/#/chords/min7/a');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Minor 7th/);
});

// URL-CH-02: Deep-link with flat root
test('URL-CH-02: /chords/maj7/bb loads Bb major 7th', async ({ page }) => {
  await page.goto('/#/chords/maj7/bb');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Major 7th/);
  await expect(page).toHaveURL(/#\/chords\/maj7\/bb/);
});

// URL-CH-03: Transposing root updates URL
test('URL-CH-03: Transposing chord root updates the URL', async ({ page }) => {
  await page.goto('/#/chords/min/a');
  await expect(page).toHaveURL(/#\/chords\/min\/a/);

  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#\/chords\/min\/bb/);
});

// URL-CH-04: Picking a chord updates URL
test('URL-CH-04: Picking Major 7th from combobox updates URL to /chords/maj7/...', async ({ page }) => {
  await page.goto('/#/chords/min/a');

  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#chord-search-filter').fill('major 7');
  await page.getByRole('option', { name: 'Major 7th' }).first().click();

  await expect(page).toHaveURL(/#\/chords\/maj7\/a/);
});

// URL-CH-05: Refreshing preserves chord + root
test('URL-CH-05: Refreshing /chords/dom7/g restores Dominant 7th in G', async ({ page }) => {
  await page.goto('/#/chords/dom7/g');
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Dominant 7th/);

  await page.reload();
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Dominant 7th/);
  await expect(page).toHaveURL(/#\/chords\/dom7\/g/);
});

// ─── Triads ───────────────────────────────────────────────────────────────────

// URL-TR-01: Deep-link to a specific group and string set
test('URL-TR-01: /triads?group=7th-shells&strings=d-g-b loads 7th Shells on D–G–B', async ({ page }) => {
  await page.goto('/#/triads?group=7th-shells&strings=d-g-b');

  // 7th Shells tab should be active (visually distinct — check aria or text)
  const seventhTab = page.getByRole('button', { name: '7th Shells' });
  await expect(seventhTab).toBeVisible();

  // Should show 7th shell chord headings
  await expect(page.getByRole('heading', { name: 'Dominant 7', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Major 7', exact: true })).toBeVisible();
});

// URL-TR-02: Switching tabs updates URL
test('URL-TR-02: Clicking Power+Add tab updates URL', async ({ page }) => {
  await page.goto('/#/triads');
  await page.getByRole('button', { name: 'Power+Add' }).click();
  await expect(page).toHaveURL(/#\/triads\?group=power-add/);
});

// URL-TR-03: Switching string set updates URL
test('URL-TR-03: Clicking E–A–D string set updates URL', async ({ page }) => {
  await page.goto('/#/triads');
  await page.getByRole('button', { name: 'E–A–D' }).click();
  await expect(page).toHaveURL(/strings=e-a-d/);
});

// URL-TR-04: Refreshing preserves group + string set
test('URL-TR-04: Refreshing /triads?group=clusters&strings=a-d-g restores selection', async ({ page }) => {
  await page.goto('/#/triads?group=clusters&strings=a-d-g');

  // Clusters headings should show
  await expect(page.getByRole('heading', { name: 'Major' })).toBeVisible();
  // Phrygian is unique to Clusters
  await expect(page.getByRole('heading', { name: 'Phrygian' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Phrygian' })).toBeVisible();
  await expect(page).toHaveURL(/group=clusters/);
  await expect(page).toHaveURL(/strings=a-d-g/);
});

// ─── Ear Training ─────────────────────────────────────────────────────────────

// URL-ET-01: Deep-link sets tonic, scale, and BPM
test('URL-ET-01: /ear?scale=major&tonic=g&bpm=100 applies all three params', async ({ page }) => {
  await page.goto('/#/ear?scale=major&tonic=g&bpm=100');

  // BPM spinbutton shows 100
  await expect(page.getByRole('spinbutton', { name: 'BPM' })).toHaveValue('100');
});

// URL-ET-02: Changing BPM updates URL
test('URL-ET-02: Adjusting BPM slider updates URL', async ({ page }) => {
  await page.goto('/#/ear');

  const bpmInput = page.getByRole('spinbutton', { name: 'BPM' });
  await bpmInput.fill('60');
  await bpmInput.press('Tab'); // commit the value

  await expect(page).toHaveURL(/bpm=60/);
});

// URL-ET-03: Refreshing /ear preserves tonic in URL
test('URL-ET-03: Refreshing ear training page preserves state via URL', async ({ page }) => {
  await page.goto('/#/ear?scale=major&tonic=e&bpm=80');

  await page.reload();
  await expect(page).toHaveURL(/scale=major/);
  await expect(page).toHaveURL(/tonic=e/);
  await expect(page).toHaveURL(/bpm=80/);
  await expect(page.getByRole('spinbutton', { name: 'BPM' })).toHaveValue('80');
});
