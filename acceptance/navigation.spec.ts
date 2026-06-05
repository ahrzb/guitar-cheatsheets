import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort());
  await page.goto('/');
});

// NAV-01: Default route redirects to Scales
test('NAV-01: Default route redirects to Scales', async ({ page }) => {
  await expect(page).toHaveURL(/\/#\/scales/);
  await expect(page.locator('h2:has-text("Two-string patterns")')).toBeVisible();
});

// NAV-02: Nav links switch pages
test('NAV-02: Nav links switch pages', async ({ page }) => {
  await page.getByRole('link', { name: 'Chords' }).click();
  await expect(page).toHaveURL(/\/#\/chords/);

  await page.getByRole('link', { name: 'Ear' }).click();
  await expect(page).toHaveURL(/\/#\/ear/);

  await page.getByRole('link', { name: 'Scales' }).click();
  await expect(page).toHaveURL(/\/#\/scales/);
});

// NAV-03: Mobile sidebar collapse/expand
test('NAV-03: Mobile sidebar collapse/expand', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  // Sidebar starts open on mobile; close it first
  const closeBtn = page.locator('button[title="Close menu"]');
  await closeBtn.click();

  const openBtn = page.locator('button[title="Open menu"]');
  await expect(openBtn).toBeVisible();
  await openBtn.click();

  await expect(closeBtn).toBeVisible();
  await expect(page.getByRole('link', { name: 'Chords' })).toBeVisible();
});

// NAV-04: Desktop sidebar collapse
test('NAV-04: Desktop sidebar collapse', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  const collapseBtn = page.locator('button[title="Collapse sidebar"]');
  await expect(collapseBtn).toBeVisible();
  await collapseBtn.click();

  const expandBtn = page.locator('button[title="Expand sidebar"]');
  await expect(expandBtn).toBeVisible();
});

// NAV-05: Active nav item visual indicator
test('NAV-05: Active nav item has active styling', async ({ page }) => {
  const scalesLink = page.getByRole('link', { name: 'Scales' });
  await expect(scalesLink).toHaveClass(/bg-gray-900/);

  await page.getByRole('link', { name: 'Chords' }).click();
  const chordsLink = page.getByRole('link', { name: 'Chords' });
  await expect(chordsLink).toHaveClass(/bg-gray-900/);
  await expect(scalesLink).not.toHaveClass(/bg-gray-900/);
});

// NAV-06: Unknown route redirects to Scales
test('NAV-06: Unknown route redirects to Scales', async ({ page }) => {
  await page.goto('/#/nonexistent');
  await expect(page).toHaveURL(/\/#\/scales/);
});
