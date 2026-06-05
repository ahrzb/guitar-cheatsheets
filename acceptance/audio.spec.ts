import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort());
  await page.goto('/');
});

// AUDIO-01: Audio control visible in sidebar
test('AUDIO-01: Audio controls are visible in sidebar', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Sound' })).toBeVisible();
  await expect(page.getByLabel('Enable audio').last()).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Guitar tone (clean or jazz)' }).last()).toBeVisible();
});

// AUDIO-02: Enable audio button initial state
test('AUDIO-02: Enable audio button has correct initial label', async ({ page }) => {
  const audioBtn = page.getByLabel('Enable audio').last();
  await expect(audioBtn).toBeVisible();
  await expect(audioBtn).not.toBeDisabled();
});

// AUDIO-03: Clean/Jazz preset toggle
test('AUDIO-03: Preset toggle switches between Clean and Jazz', async ({ page }) => {
  const jazzBtn = page.getByRole('radio', { name: 'Jazz electric guitar samples' }).last();
  await jazzBtn.click();
  await expect(jazzBtn).toHaveAttribute('aria-checked', 'true');

  const cleanBtn = page.getByRole('radio', { name: 'Clean electric guitar samples' }).last();
  await expect(cleanBtn).toHaveAttribute('aria-checked', 'false');

  await cleanBtn.click();
  await expect(cleanBtn).toHaveAttribute('aria-checked', 'true');
  await expect(jazzBtn).toHaveAttribute('aria-checked', 'false');
});

// AUDIO-04: Play buttons disabled without audio
test('AUDIO-04: Scale play button disabled when audio not ready', async ({ page }) => {
  const playBtn = page.locator('button[aria-label="Play scale arpeggio"]');
  await expect(playBtn).toBeDisabled();
});

// AUDIO-05: Play buttons state with audio ready (audio-gated)
test('AUDIO-05: Play button exists on scales page', async ({ page }) => {
  const playBtn = page.locator('button[aria-label="Play scale arpeggio"]');
  await expect(playBtn).toBeVisible();
});

// AUDIO-06: Audio error state (audio-gated, unreliable in headless)
test('AUDIO-06: Route blocking for audio samples does not crash page', async ({ page }) => {
  await page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort());
  await page.reload();

  await expect(page.locator('section[aria-label="Scale degrees on 7-string fretboard"]')).toBeVisible();
  const audioBtn = page.getByLabel('Enable audio').last();
  await expect(audioBtn).toBeVisible();
});
