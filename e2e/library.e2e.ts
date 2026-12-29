import { expect, test } from '@playwright/test';
import { useCategories } from './categories';
import { exampleSongCount } from './example-songs';

test('finds a song by words from the middle of a verse', async ({ page }) => {
  await page.goto('/songs');
  await expect(page.getByRole('listitem')).toHaveCount(exampleSongCount);
  await page.getByRole('searchbox').fill('durch der engelein');
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('link', { name: /Stille Nacht/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stille Nacht, Heilige Nacht');
});

test('says so when nothing is found', async ({ page }) => {
  await page.goto('/songs');
  await page.getByRole('searchbox').fill('xyz');
  await expect(page.getByText('No song contains “xyz”.')).toBeVisible();
});

test('lists the songs of a category, also after returning from a song', async ({ page }) => {
  await useCategories(page);
  await page.goto('/songs');
  const titles = page.locator('.song-title');
  await expect(page.getByRole('radio')).toHaveCount(5);
  await expect(page.getByRole('group', { name: 'Category' }).locator('label')).toHaveText([
    'All',
    'Kinderlieder',
    'Kirchenlieder',
    'Pfadfinderlieder',
    'Weihnachtslieder',
  ]);
  await page.locator('label', { hasText: 'Weihnachtslieder' }).click();
  await expect(titles).toHaveText(['Angels', 'Bells']);
  await page.getByRole('link', { name: /Bells/ }).click();
  await page.getByRole('link', { name: 'Back to all songs' }).click();
  await expect(page.getByRole('radio', { name: 'Weihnachtslieder' })).toBeChecked();
  await expect(titles).toHaveText(['Angels', 'Bells']);
  await page.getByText('All', { exact: true }).click();
  await expect(titles).toHaveCount(4);
});

test('searches within the category', async ({ page }) => {
  await useCategories(page);
  await page.goto('/songs');
  await page.locator('label', { hasText: 'Weihnachtslieder' }).click();
  await page.getByRole('searchbox').fill('bell');
  await expect(page.locator('.song-title')).toHaveText(['Bells']);
  await page.getByRole('searchbox').fill('campfire');
  await expect(page.getByText('No song in “Weihnachtslieder” contains “campfire”.')).toBeVisible();
});

test('offers no choice without categories', async ({ page }) => {
  await page.route('**/songs.json', (route) =>
    route.fulfill({ json: [{ id: 'a', abc: 'X:1\nT:Alone\nK:C\nC4|]\n' }] }),
  );
  await page.goto('/songs');
  await expect(page.locator('.song-title')).toHaveText('Alone');
  await expect(page.getByRole('radio')).toHaveCount(0);
});

test('changes the language at once and remembers it', async ({ page }) => {
  await page.goto('/songs');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByText('Deutsch').click();
  await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Liederbuch');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test.describe('with a German device', () => {
  test.use({ locale: 'de-AT' });
  test('starts in German', async ({ page }) => {
    await page.goto('/songs');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Liederbuch');
  });
});
