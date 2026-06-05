import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('guitar-cheatsheets-theme'));
  await page.reload();
});

// THEME-01: Theme toggle switches mode
test('THEME-01: Theme toggle switches between light and dark', async ({ page }) => {
  const darkBtn = page.getByRole('radio', { name: 'Dark theme' }).last();
  await darkBtn.click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  const lightBtn = page.getByRole('radio', { name: 'Light theme' }).last();
  await lightBtn.click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

// THEME-02: Theme preference persists after reload
test('THEME-02: Dark theme persists after reload', async ({ page }) => {
  const darkBtn = page.getByRole('radio', { name: 'Dark theme' }).last();
  await darkBtn.click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  const stored = await page.evaluate(() =>
    localStorage.getItem('guitar-cheatsheets-theme'),
  );
  expect(stored).toBe('dark');

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

// THEME-03: System theme preference
test('THEME-03: System theme preference is followed', async ({ page }) => {
  const systemBtn = page.getByRole('radio', { name: 'Match system appearance' }).last();
  await systemBtn.click();

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

// THEME-04: Theme toggle has accessible ARIA attributes
test('THEME-04: Theme toggle has accessible ARIA attributes', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Color theme' }).last();
  await expect(group).toBeVisible();

  const buttons = group.locator('button[role="radio"]');
  const count = await buttons.count();
  expect(count).toBe(3);

  for (const btn of await buttons.all()) {
    await expect(btn).toHaveAttribute('aria-checked');
  }
});
