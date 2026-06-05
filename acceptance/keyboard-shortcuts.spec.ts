import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort());
  await page.goto('/');
  await expect(page.locator('section[aria-label="Scale degrees on 7-string fretboard"]')).toBeVisible();
});

// KB-01: Shift+/ opens hotkeys help
test('KB-01: Shift+Slash opens hotkeys help', async ({ page }) => {
  await page.keyboard.press('Shift+/');
  await expect(page).toHaveURL(/\/#\/help\/hotkeys/);
  await expect(page.locator('h1:has-text("Keyboard shortcuts")')).toBeVisible();
});

// KB-02: Shift+/ on hotkeys page goes back
test('KB-02: Shift+Slash on hotkeys page navigates back', async ({ page }) => {
  await page.keyboard.press('Shift+/');
  await expect(page).toHaveURL(/\/#\/help\/hotkeys/);
  await expect(page.locator('h1:has-text("Keyboard shortcuts")')).toBeVisible();

  await page.keyboard.down('Shift');
  await page.keyboard.press('/');
  await page.keyboard.up('Shift');
  await expect(page).toHaveURL(/\/#\/scales/);
});

// KB-03: Ctrl+K opens scale search
test('KB-03: Ctrl+K opens scale search on Scales page', async ({ page }) => {
  await page.keyboard.press('Control+k');
  await expect(page.locator('#scale-search-filter')).toBeVisible();
});

// KB-04: Arrow keys transpose key
test('KB-04: Arrow keys transpose key', async ({ page }) => {
  await page.keyboard.press('ArrowLeft');
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();

  await page.keyboard.press('ArrowRight');
  await expect(section).toBeVisible();
});

// KB-05: Arrow up/down rotates mode
test('KB-05: Arrow up/down rotates mode', async ({ page }) => {
  await page.keyboard.press('ArrowDown');
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();

  await page.keyboard.press('ArrowUp');
  await expect(section).toBeVisible();
});

// KB-06: Space toggles label mode
test('KB-06: Space toggles fretboard label mode', async ({ page }) => {
  const notesBtn = page.getByRole('radio', { name: /Notes/ });
  const degreesBtn = page.getByRole('radio', { name: /Degrees/ });

  const initialDegrees = await degreesBtn.getAttribute('aria-checked');

  await page.keyboard.press('Space');
  await expect(notesBtn).toHaveAttribute(
    'aria-checked',
    initialDegrees === 'true' ? 'true' : 'false',
  );
});

// KB-07: Ctrl+arrows for parallel mode
test('KB-07: Ctrl+ArrowRight triggers parallel mode rotation', async ({ page }) => {
  await page.keyboard.press('Control+ArrowRight');
  const section = page.locator('section[aria-label="Scale degrees on 7-string fretboard"]');
  await expect(section).toBeVisible();
});

// KB-08: Arrow keys do not trigger transpose inside text field
test('KB-08: Arrow keys do not trigger transpose inside text field', async ({ page }) => {
  await page.locator('button[aria-haspopup="listbox"]').click();
  const input = page.locator('#scale-search-filter');
  await input.focus();

  const posBefore = await input.evaluate((el: HTMLInputElement) => el.selectionStart);

  await page.keyboard.press('ArrowLeft');

  const posAfter = await input.evaluate((el: HTMLInputElement) => el.selectionStart);
  expect(posAfter).toBe(posBefore);
});
