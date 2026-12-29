import { expect, type Page, test } from '@playwright/test';
import { useCategories } from './categories';

const wide = { width: 1280, height: 800 };
const titles = (page: Page) => page.locator('.song-title');
const recent = (page: Page) => page.getByRole('region', { name: 'Opened last' });
const tiles = (page: Page) => page.getByRole('region', { name: 'Songbook' }).getByRole('link');

test.beforeEach(async ({ page }) => useCategories(page));

test('finds songs right away and offers the rest again afterwards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Liederfunke');
  await page.getByRole('searchbox').fill('bell');
  await expect(titles(page)).toHaveText(['Bells']);
  await expect(tiles(page)).toHaveCount(0);
  await page.getByRole('searchbox').fill('');
  await expect(tiles(page)).toHaveCount(5);
  await expect(titles(page)).toHaveCount(0);
});

test('leads to a category and to all songs', async ({ page }) => {
  await page.goto('/');
  await expect(tiles(page)).toHaveText([
    /All songs\s*4/,
    /Kinderlieder\s*1/,
    /Kirchenlieder\s*1/,
    /Pfadfinderlieder\s*1/,
    /Weihnachtslieder\s*2/,
  ]);
  await tiles(page).filter({ hasText: 'Weihnachtslieder' }).click();
  await expect(page).toHaveURL('/songs');
  await expect(titles(page)).toHaveText(['Angels', 'Bells']);
  await expect(page.getByRole('radio', { name: 'Weihnachtslieder' })).toBeChecked();
  await page.goBack();
  await tiles(page).filter({ hasText: 'All songs' }).click();
  await expect(titles(page)).toHaveCount(4);
});

test('remembers the songs opened last, the newest first', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('liederfunke.recentSongs'))
      localStorage.setItem('liederfunke.recentSongs', '["gone","dance"]');
  });
  await page.goto('/songs/angels');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Angels');
  await page.goto('/songs/bells');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bells');
  await page.goto('/songs/angels');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Angels');
  await page.goto('/');
  await expect(recent(page).locator('.song-title')).toHaveText(['Angels', 'Bells', 'Dance']);
  await recent(page).getByRole('link', { name: /Bells/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bells');
});

test('keeps at most five songs and mentions none before the first', async ({ page }) => {
  const songs = Array.from({ length: 7 }, (_, index) => ({
    id: `song-${index}`,
    abc: `X:1\nT:Song ${index}\nK:C\nC4|]\nw:la\n`,
  }));
  await page.route('**/songs.json', (route) => route.fulfill({ json: songs }));
  await page.goto('/');
  await expect(tiles(page)).toHaveCount(1);
  await expect(recent(page)).toHaveCount(0);
  for (const { id } of songs) {
    await page.goto(`/songs/${id}`);
    await expect(page.locator('app-notation svg').first()).toBeVisible();
  }
  await page.goto('/');
  await expect(recent(page).locator('.song-title')).toHaveText(
    [6, 5, 4, 3, 2].map((index) => `Song ${index}`),
  );
});

test('starts a session and leads back to it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Sing together/ }).click();
  await page.getByRole('button', { name: 'Start a session' }).click();
  await expect(page.getByRole('textbox', { name: 'Invitation' })).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).first().click();
  await expect(page).toHaveURL(/\/\?session=.*leader=true/);
  await page.goto('/');
  await expect(page.locator('app-rejoin-button button')).toBeVisible();
});

test('waits for the leader and offers nothing else', async ({ page }) => {
  await page.goto('/?session=11111111-1111-4111-8111-111111111111');
  await expect(page.getByText('Waiting for the leader')).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(tiles(page)).toHaveCount(0);
});

test('leaves the search to the menu on a wide screen and names the category', async ({ page }) => {
  await page.setViewportSize(wide);
  await page.goto('/');
  const menu = page.getByRole('complementary', { name: 'Menu' });
  await expect(menu.locator('[aria-current]')).toHaveText('Home');
  await expect(page.getByRole('searchbox')).toHaveCount(1);
  await tiles(page).filter({ hasText: 'Weihnachtslieder' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Weihnachtslieder');
  await expect(titles(page)).toHaveCount(2);
  await menu.getByRole('link', { name: 'All songs' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Songbook');
  await expect(titles(page)).toHaveCount(4);
  await menu.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
});

for (const width of [320, 1280])
  for (const colorScheme of ['light', 'dark'] as const)
    test(`fits ${width} pixels, ${colorScheme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme });
      await page.addInitScript(() =>
        localStorage.setItem('liederfunke.recentSongs', '["bells","dance"]'),
      );
      await page.goto('/');
      await expect(recent(page)).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      const heights = await page
        .locator('app-home-page')
        .locator('button:visible, main a')
        .evaluateAll((all) => all.map((target) => target.getBoundingClientRect().height));
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
      await page.screenshot({ path: testInfo.outputPath('home.png'), fullPage: true });
    });
