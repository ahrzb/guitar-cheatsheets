import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/triads');
});

// TR-01: Chord shape explorer renders
test('TR-01: Chord shape explorer renders with tabs and string set selector', async ({ page }) => {
  // Category tabs
  await expect(page.getByRole('button', { name: 'Triads' })).toBeVisible()
  await expect(page.getByRole('button', { name: '7th Shells' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Power+Add' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Clusters' })).toBeVisible()

  // String set selector
  await expect(page.getByRole('button', { name: 'E–A–D' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'A–D–G' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'D–G–B' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'G–B–e' })).toBeVisible()

  // Default selection shows triad shapes on G–B–e
  await expect(page.getByRole('heading', { name: 'Major' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Minor' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Diminished' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Augmented' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sus2' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sus4' })).toBeVisible()
})

// TR-02: Switching tabs updates displayed shapes
test('TR-02: Switching category tabs updates displayed shapes', async ({ page }) => {
  // Default: Triads tab shows all 6 triad types
  await expect(page.getByRole('heading', { name: 'Major' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Minor' })).toBeVisible()

  // Switch to 7th Shells
  await page.getByRole('button', { name: '7th Shells' }).click()
  await expect(page.getByRole('heading', { name: 'Dominant 7' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Major', exact: true })).not.toBeVisible()

  // Switch to Clusters
  await page.getByRole('button', { name: 'Clusters' }).click()
  await expect(page.getByRole('heading', { name: 'Phrygian' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dominant 7' })).not.toBeVisible()
})
