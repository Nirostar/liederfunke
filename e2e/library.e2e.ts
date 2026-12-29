import { expect, test } from '@playwright/test';

test('finds a song by words from the middle of a verse', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('durch der engelein');
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('link', { name: /Stille Nacht/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stille Nacht, Heilige Nacht');
  await page.getByRole('link', { name: 'Back to the start page' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
});

test('says so when nothing is found', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('xyz');
  await expect(page.getByText('No song contains “xyz”.')).toBeVisible();
});

test('changes the language at once and remembers it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByText('Deutsch').click();
  await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Was singen wir?')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test.describe('with a German device', () => {
  test.use({ locale: 'de-AT' });
  test('starts in German', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Was singen wir?')).toBeVisible();
  });
});
