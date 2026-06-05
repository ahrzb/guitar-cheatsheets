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
  await expect(page.getByRole('heading', { name: 'Major 7', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Minor 7', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Minor-Major 7' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Major', exact: true })).not.toBeVisible()

  // Switch to Clusters
  await page.getByRole('button', { name: 'Clusters' }).click()
  await expect(page.getByRole('heading', { name: 'Phrygian' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dominant 7' })).not.toBeVisible()
})

// TR-03: Switching string sets updates displayed shapes
test('TR-03: Switching string sets re-renders shape diagrams', async ({ page }) => {
  // Start on default G–B–e — Major heading should be visible
  await expect(page.getByRole('heading', { name: 'Major', exact: true })).toBeVisible()

  // Switch to E–A–D
  await page.getByRole('button', { name: 'E–A–D' }).click()
  // E–A–D button should now appear active (selected)
  const eadBtn = page.getByRole('button', { name: 'E–A–D' })
  await expect(eadBtn).toHaveClass(/bg-stone-900|bg-stone-100/)
  // Triad headings that have shapes on E–A–D are still shown
  await expect(page.getByRole('heading', { name: 'Major', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Minor', exact: true })).toBeVisible()

  // Switch to D–G–B
  await page.getByRole('button', { name: 'D–G–B' }).click()
  await expect(page.getByRole('heading', { name: 'Major', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Minor', exact: true })).toBeVisible()
})

// TR-04: Augmented triad shows exactly one shape per string set (symmetric deduplication)
test('TR-04: Augmented triad shows exactly one shape card per string set', async ({ page }) => {
  for (const stringSet of ['G–B–e', 'D–G–B', 'A–D–G', 'E–A–D']) {
    await page.getByRole('button', { name: stringSet }).click()

    // Locate the Augmented section by its heading, then count shape cards inside it
    const augHeading = page.getByRole('heading', { name: 'Augmented', exact: true })
    await expect(augHeading).toBeVisible()

    // The grid immediately follows the heading inside the same parent div
    const augSection = page.locator('div.space-y-2', { has: augHeading })
    const shapeCards = augSection.locator('div.shrink-0')
    await expect(shapeCards).toHaveCount(1)
  }
})
