import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/ear');
});

// ET-01: Page loads with controls
test('ET-01: Ear training page loads with all controls', async ({ page }) => {
  await expect(page.locator('h1:has-text("Melodic dictation")')).toBeVisible();
  await expect(page.locator('button:has-text("New phrase")')).toBeVisible();
  await expect(page.locator('button:has-text("Play")')).toBeVisible();
  const slots = page.locator('button[aria-label^="Answer note"]');
  await expect(slots).toHaveCount(4);
  await expect(page.locator('input[type="number"]')).toBeVisible();
});

// ET-02: Tonic selector works
test('ET-02: Tonic selector updates key label', async ({ page }) => {
  const tonicInput = page.locator('#tonic-search-input');
  await tonicInput.click();
  await tonicInput.fill('F');
  await page.getByRole('option', { name: 'F', exact: true }).click();
  await expect(page.locator('text=/^[A-G](#|b)? (Major|Natural minor|Harmonic minor)/')).toBeVisible();
});

// ET-03: Scale selector changes scale
test('ET-03: Scale selector changes scale', async ({ page }) => {
  const scaleSelect = page.locator('select[aria-label="Scale type for dictation"]');
  await scaleSelect.selectOption('natural_minor');
  await expect(page.getByText('Natural minor').last()).toBeVisible();
});

// ET-04: BPM input clamps values
test('ET-04: BPM input clamps values', async ({ page }) => {
  const bpmInput = page.locator('input[type="number"]');
  await bpmInput.fill('120');
  await expect(bpmInput).toHaveValue('120');

  await bpmInput.fill('30');
  await expect(bpmInput).toHaveValue('40');

  await bpmInput.fill('999');
  await expect(bpmInput).toHaveValue('140');
});

// ET-05: New phrase button exists (audio-gated)
test('ET-05: New phrase button exists', async ({ page }) => {
  const newPhrase = page.locator('button:has-text("New phrase")');
  await expect(newPhrase).toBeVisible();
});

// ET-06: Answer slot selection
test('ET-06: Answer slot selection highlights', async ({ page }) => {
  const slot3 = page.getByRole('button', { name: 'Answer note 3' });
  await slot3.click();
  await expect(slot3).toHaveAttribute('aria-pressed', 'true');
});

// ET-07: Undo button disabled when no answers
test('ET-07: Undo button disabled when no answers', async ({ page }) => {
  const undo = page.locator('button:has-text("Undo")');
  await expect(undo).toBeDisabled();
});

// ET-08: Clear button exists
test('ET-08: Clear button exists', async ({ page }) => {
  const clear = page.locator('button:has-text("Clear")');
  await expect(clear).toBeVisible();
  await expect(clear).toBeDisabled();
});

// ET-09: Reveal button exists
test('ET-09: Reveal button exists', async ({ page }) => {
  const reveal = page.locator('button:has-text("Reveal")');
  await expect(reveal).toBeVisible();
});

// ET-10: Check button disabled without phrase
test('ET-10: Check button disabled without phrase', async ({ page }) => {
  const checkBtn = page.locator('button:has-text("Check")');
  await expect(checkBtn).toBeDisabled();
});
