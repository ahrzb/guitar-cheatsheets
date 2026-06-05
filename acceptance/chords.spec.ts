import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/chords');
});

// CH-01: Default state renders combobox, degree picker, and fretboard
test('CH-01: Default state renders all UI sections', async ({ page }) => {
  // Combobox trigger
  await expect(page.locator('button[aria-haspopup="listbox"]')).toBeVisible();

  // Degree picker group
  await expect(page.getByRole('group', { name: 'Chord degrees and pitch classes' })).toBeVisible();

  // Root degree button (always locked on)
  await expect(page.getByRole('button', { name: 'Root — always in chord' })).toBeVisible();

  // Fretboard section
  await expect(page.locator('section[aria-label*="chord tones on fretboard"]')).toBeVisible();
});

// CH-02: Opening combobox shows searchable list with chord groups
test('CH-02: Combobox opens and shows chord groups', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();

  // Search input appears
  await expect(page.locator('#chord-search-filter')).toBeVisible();

  // Group labels visible
  await expect(page.locator('#chord-search-listbox').getByText('Triads')).toBeVisible();
  await expect(page.locator('#chord-search-listbox').getByText('7th Chords')).toBeVisible();
});

// CH-03: Searching by chord name filters results
test('CH-03: Search filters chord list', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#chord-search-filter').fill('minor 7');

  await expect(page.getByRole('option', { name: /minor 7/i }).first()).toBeVisible();
  // Triads group header should not appear when filtered to 7th chords
  await expect(page.locator('#chord-search-listbox').getByText('Triads')).not.toBeVisible();
});

// CH-04: Search with root prefix shows per-item root hint on each result
test('CH-04: Root prefix in search shows hint on each item', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#chord-search-filter').fill('Cm');

  // Root hint appears per-item in the results
  await expect(page.locator('text=Root → C').first()).toBeVisible();
});

// CH-05: Picking a chord updates the combobox trigger label
test('CH-05: Picking a chord updates the trigger label', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#chord-search-filter').fill('major 7');
  await page.getByRole('option', { name: /major 7th/i }).first().click();

  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(/major 7/i);
});

// CH-06: Picking with root prefix (e.g. "Em") sets root on the fretboard section
test('CH-06: Picking with root prefix sets root and quality', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.locator('#chord-search-filter').fill('Em');

  // Pick the Minor option (sets root to E + minor quality)
  // aria-label includes the full hint text, so match on the start
  await page.getByRole('option', { name: /^minor\./i }).first().click();

  // Fretboard section aria-label should start with "E"
  const section = page.locator('section[aria-label*="chord tones on fretboard"]');
  await expect(section).toHaveAttribute('aria-label', /^E/);
});

// CH-07: Toggling a degree button adds/removes it from the chord
test('CH-07: Toggling a degree updates chord membership', async ({ page }) => {
  // b3 is in the default Am chord
  const b3btn = page.getByRole('button', { name: 'b3: in chord; click to remove' });
  await expect(b3btn).toBeVisible();
  await b3btn.click();

  // After removal it flips to "not in chord"
  await expect(page.getByRole('button', { name: 'b3: not in chord; click to add' })).toBeVisible();
});

// CH-08: Label mode toggle switches between intervals and note names
test('CH-08: Label mode toggle works', async ({ page }) => {
  // FretboardLabelModeToggle renders as a "Fretboard labels" radio group with Degrees/Notes
  const radioGroup = page.getByRole('radiogroup', { name: 'Fretboard labels' });
  await expect(radioGroup).toBeVisible();

  const notesRadio   = radioGroup.getByRole('radio', { name: 'Notes' });
  const degreesRadio = radioGroup.getByRole('radio', { name: 'Degrees' });

  await notesRadio.click();
  await expect(notesRadio).toBeChecked();

  await degreesRadio.click();
  await expect(degreesRadio).toBeChecked();
});

// CH-09: Transpose chevron button changes the root
test('CH-09: Transpose up button changes root', async ({ page }) => {
  // Default is Am; fretboard section aria-label starts with "A"
  const section = page.locator('section[aria-label*="chord tones on fretboard"]');
  await expect(section).toHaveAttribute('aria-label', /^A/);

  await page.getByRole('button', { name: 'Transpose up one semitone' }).click();

  // After one semitone up the root should be A# or Bb (not A)
  await expect(section).not.toHaveAttribute('aria-label', /^A[^#b]/);
});
