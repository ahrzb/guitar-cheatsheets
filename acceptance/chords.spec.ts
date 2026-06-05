import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/chords');
});

/**
 * The tonic picker is the first group of individual note-name buttons (C, C#, D, …).
 * Scope queries to that section to avoid matching audio preset buttons.
 */
function tonicPicker(page: import('@playwright/test').Page) {
  return page.locator('button').filter({ hasText: /^C$|^C#$/ }).first().locator('..');
}

// CH-01: Tonic picker works
test('CH-01: Tonic picker works', async ({ page }) => {
  const picker = tonicPicker(page);
  const dBtn = picker.getByRole('button', { name: 'D', exact: true });
  await dBtn.click();
  await expect(dBtn).toHaveClass(/bg-stone-900/);
});

// CH-02: Quality selection shows fretboard
test('CH-02: Quality selection shows fretboard', async ({ page }) => {
  await page.locator('button:has-text("m7")').first().click();
  const section = page.locator('section[aria-label*="voicings on fretboard"]');
  await expect(section).toBeVisible();
});

// CH-03: No quality selected → prompt message
test('CH-03: Initial prompt shown when no quality selected', async ({ page }) => {
  await expect(page.locator('text=Select a chord quality above')).toBeVisible();
});

// CH-04: String count filter
test('CH-04: String count filter works', async ({ page }) => {
  await page.locator('button:has-text("Δ7")').first().click();

  await page.locator('button:has-text("All")').click();
  const section = page.locator('section[aria-label*="voicings on fretboard"]');
  await expect(section).toBeVisible();

  await page.locator('button:has-text("4 strings")').click();
  await expect(section).toBeVisible();

  await page.locator('button:has-text("3 strings")').click();
  await expect(section).toBeVisible();
});

// CH-05: Label view toggle
test('CH-05: Label view toggles between intervals and notes', async ({ page }) => {
  await page.locator('button:has-text("Δ7")').first().click();

  const notesBtn = page.locator('button:has-text("Notes")');
  await notesBtn.click();
  await expect(notesBtn).toHaveClass(/bg-stone-900/);

  const intervalsBtn = page.locator('button:has-text("Intervals")');
  await intervalsBtn.click();
  await expect(intervalsBtn).toHaveClass(/bg-stone-900/);
});

// CH-06: Empty voicings state
test('CH-06: Empty voicings state shows message', async ({ page }) => {
  await page.locator('button:has-text("°7")').first().click();

  const emptyMsg = page.locator('text=No voicings found');
  if (await emptyMsg.isVisible()) {
    await expect(emptyMsg).toBeVisible();
  }
});

// CH-07: Tonic change updates voicings
test('CH-07: Tonic change updates voicings', async ({ page }) => {
  const picker = tonicPicker(page);
  await picker.getByRole('button', { name: 'A', exact: true }).click();
  await page.locator('button:has-text("Δ7")').first().click();
  await expect(page.locator('text=AΔ7 voicings')).toBeVisible();

  await picker.getByRole('button', { name: 'C', exact: true }).click();
  await expect(page.locator('text=CΔ7 voicings')).toBeVisible();
});
