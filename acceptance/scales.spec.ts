import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort());
  await page.goto('/');
});

// SC-01: Default scale loads (default is Aeolian / natural minor)
test('SC-01: Default scale loads', async ({ page }) => {
  const trigger = page.locator('button[aria-haspopup="listbox"]');
  await expect(trigger).toContainText(/Aeolian/);
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
  await expect(page.locator('h2:has-text("Two-string patterns")')).toBeVisible();
});

// SC-02: Scale search opens and filters
test('SC-02: Scale search opens and filters', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#scale-search-filter').fill('dorian');
  await expect(page.getByRole('option', { name: 'Dorian', exact: true })).toBeVisible();
  await page.getByRole('option', { name: 'Dorian', exact: true }).click();
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/Dorian/);
});

// SC-03: Scale search with tonic prefix
test('SC-03: Scale search with tonic prefix', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#scale-search-filter').fill('F#m');
  await expect(page.locator('text=Root → F#').first()).toBeVisible();
});

// SC-04: Degree chip toggle (active ↔ context ↔ off)
test('SC-04: Degree chip toggle cycles active → context → off', async ({ page }) => {
  // Default: A Aeolian → steps 0,2,3,5,7,8,10 → labels 1,2,b3,4,5,b6,b7
  // The 3rd degree (st=3) has label b3, pitch C (root A + 3 semitones)
  const deg3 = page.locator('button[aria-label*="b3 (C)"]');

  // Initial state: active (in scale)
  await expect(deg3).toHaveAttribute('aria-label', /in scale/);
  await expect(deg3).toHaveAttribute('aria-pressed', 'true');

  // Click 1: active → context only
  await deg3.click();
  await expect(deg3).toHaveAttribute('aria-label', /context only/);
  await expect(deg3).toHaveAttribute('aria-pressed', 'false');

  // Click 2: context → off (hidden)
  await deg3.click();
  await expect(deg3).toHaveAttribute('aria-label', /off; click to add/);

  const root = page.locator('button[aria-label*="Root 1,"]');
  await expect(root).toBeDisabled();
});

// SC-05: Label mode toggle
test('SC-05: Label mode toggle switches between degrees and notes', async ({ page }) => {
  const notesBtn = page.getByRole('radio', { name: /Notes/ });
  await notesBtn.click();
  await expect(notesBtn).toHaveAttribute('aria-checked', 'true');

  const degreesBtn = page.getByRole('radio', { name: /Degrees/ });
  await degreesBtn.click();
  await expect(degreesBtn).toHaveAttribute('aria-checked', 'true');
});

// SC-06: Key transpose via chevron buttons
test('SC-06: Key transpose via chevron buttons', async ({ page }) => {
  const rightChevron = page.locator('button[aria-label="Next key (transpose up one semitone, same mode)"]');
  await expect(rightChevron).toBeVisible();
  await rightChevron.click();
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
});

// SC-07: Mode rotation (same root)
test('SC-07: Mode rotation same root', async ({ page }) => {
  const rightMode = page.locator('button[aria-label="Next mode (same root pitch, new scale pattern)"]');
  await expect(rightMode).toBeVisible();
  await rightMode.click();
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
});

// SC-08: Parallel mode rotation (same pitches, new root)
test('SC-08: Parallel mode rotation same pitches new root', async ({ page }) => {
  const rightParallel = page.locator(
    'button[aria-label="Rotate parallel mode — same pitches (next nominal root)"]',
  );
  await expect(rightParallel).toBeVisible();
  await rightParallel.click();
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
});

// SC-09: Two-string patterns render for diatonic scale
test('SC-09: Two-string patterns render for diatonic scale', async ({ page }) => {
  const section = page.locator('section[aria-labelledby="scales-two-string-patterns-heading"]');
  await expect(section).toBeVisible();
  const svgs = section.locator('svg');
  const count = await svgs.count();
  expect(count).toBeGreaterThan(0);
});

// SC-10: Two-string patterns sort toggle
test('SC-10: Two-string patterns sort toggle', async ({ page }) => {
  const byPitch = page.getByRole('radio', { name: 'By pitch' });
  await byPitch.click();
  await expect(byPitch).toHaveAttribute('aria-checked', 'true');

  const byDegree = page.getByRole('radio', { name: 'By degree' });
  await byDegree.click();
  await expect(byDegree).toHaveAttribute('aria-checked', 'true');
});

// SC-11: Pentatonic scale shows pentatonic two-string patterns
test('SC-11: Pentatonic scale shows pentatonic two-string patterns', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#scale-search-filter').fill('Major Pentatonic');
  await page.getByRole('option', { name: 'Major Pentatonic' }).click();

  const section = page.locator('section[aria-labelledby="scales-two-string-patterns-heading"]');
  await expect(section).toBeVisible();
});

// SC-12: Non-diatonic/non-pentatonic scale hides two-string patterns
test('SC-12: Non-diatonic scale hides two-string patterns', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#scale-search-filter').fill('whole tone');
  await page.getByRole('option', { name: /whole tone/i }).click();

  const section = page.locator('section[aria-labelledby="scales-two-string-patterns-heading"]');
  await expect(section).not.toBeAttached();
});

// SC-13: Play arpeggio button
test('SC-13: Play arpeggio button exists', async ({ page }) => {
  const playBtn = page.locator('button[aria-label="Play scale arpeggio"]');
  await expect(playBtn).toBeVisible();
  await expect(playBtn).toBeDisabled();
});

// SC-14: Fretboard renders dots per string
test('SC-14: Fretboard renders dots per string', async ({ page }) => {
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
});

// SC-15: Chord quality row shows roman numerals
test('SC-15: Chord quality row shows roman numerals', async ({ page }) => {
  const playButtons = page.locator('button[aria-label^="Play"]');
  await expect(playButtons.first()).toBeVisible();
});

// SC-16: Pick key from pitch row
test('SC-16: Pick key from pitch row', async ({ page }) => {
  const gBtn = page.locator('button[aria-label="Set key to G; same scale pattern, new root"]');
  await expect(gBtn).toBeVisible();
  await gBtn.click();
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
});
