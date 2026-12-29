import { expect, type Page, test } from '@playwright/test';
import { useCategories } from './categories';
import { openFromHome } from './example-songs';

test.use({ viewport: { width: 1280, height: 800 }, isMobile: false });

const menu = (page: Page) => page.getByRole('complementary', { name: 'Menu' });
const burger = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });

async function expectPageBesideMenu(page: Page) {
  const { x, width } = (await menu(page).boundingBox())!;
  expect(x).toBe(0);
  for (const part of ['banner', 'main'] as const)
    expect((await page.getByRole(part).boundingBox())!.x).toBeGreaterThanOrEqual(width);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => useCategories(page));

test('stays beside the start page and shows a newer version', async ({ page }) => {
  await page.route('**/newer-release.json', (route) =>
    route.fulfill({ json: { version: '9.1.0' } }),
  );
  await page.goto('/');
  await expect(menu(page).getByRole('link', { name: 'Version 9.1.0 is available' })).toBeVisible();
  await expect(menu(page).locator('[aria-current]')).toHaveText('Home');
  await expect(page.getByRole('searchbox')).toHaveCount(1);
  await expectPageBesideMenu(page);
});

test('searches in all folders, also while a song is open', async ({ page }) => {
  await page.goto('/songs/dance');
  await expect(page.getByRole('searchbox')).toHaveCount(1);
  await page.getByRole('searchbox').fill('bell');
  await expect(menu(page).getByRole('listitem')).toHaveText(['Bells']);
  await expect(menu(page).locator('summary')).toHaveCount(0);
  await menu(page).getByRole('link', { name: 'Bells' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bells');
  await page.getByRole('searchbox').fill('xyz');
  await expect(menu(page).getByText('No song contains “xyz”.')).toBeVisible();
  await menu(page).getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(menu(page).locator('summary')).toHaveCount(4);
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`stays as it is while songs are opened, ${colorScheme}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await menu(page).getByText('Weihnachtslieder').click();
    await page.screenshot({ path: testInfo.outputPath('list.png') });
    for (const title of ['Angels', 'Bells']) {
      await menu(page).getByRole('link', { name: title }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await expect(menu(page).locator('[aria-current]:visible')).toHaveText(title);
      await expect(menu(page).locator('details[open]')).toHaveCount(1);
    }
    await expect(page.locator('app-notation svg').first()).toBeVisible();
    await expectPageBesideMenu(page);
    await page.screenshot({ path: testInfo.outputPath('song.png') });
  });

test('folds the other folder when one is opened, and keeps the opened one in sight', async ({
  page,
}) => {
  const songs = ['First', 'Second'].flatMap((category) =>
    Array.from({ length: 30 }, (_, index) => ({
      id: `${category}-${index}`,
      abc: `X:1\nT:${category} ${index}\n% category: ${category} folder\nK:C\nC4|]\nw:la\n`,
    })),
  );
  await page.route('**/songs.json', (route) => route.fulfill({ json: songs }));
  await page.goto('/');
  const folder = (name: string) => menu(page).locator('summary', { hasText: name });
  await folder('First').click();
  await expect(menu(page).getByRole('listitem')).toHaveCount(30);
  await folder('Second').click();
  await expect(menu(page).locator('details[open] > summary')).toHaveText(['Second folder']);
  await expect(folder('Second')).toBeInViewport({ ratio: 1 });
  await expect(menu(page).getByRole('link', { name: 'Second 0' })).toBeInViewport({ ratio: 1 });
  await folder('Second').click();
  await expect(menu(page).locator('details[open]')).toHaveCount(0);
});

test('unfolds the folder of a song that is opened by its address', async ({ page }) => {
  await page.goto('/songs/campfire');
  await expect(menu(page).locator('details[open] > summary')).toHaveText('Kinderlieder');
  await expect(menu(page).locator('[aria-current]:visible')).toHaveText('Campfire');
});

test('keeps its place in a long folder', async ({ page }) => {
  const songs = Array.from({ length: 60 }, (_, index) => ({
    id: `song-${index + 10}`,
    abc: `X:1\nT:Song ${index + 10}\n% category: Many\nM:4/4\nL:1/4\nK:C\nC4|]\nw:la\n`,
  }));
  await page.route('**/songs.json', (route) => route.fulfill({ json: songs }));
  await page.goto('/songs/song-60');
  const link = (title: string) => menu(page).getByRole('link', { name: title });
  await expect(link('Song 60')).toBeInViewport({ ratio: 1 });
  await link('Song 65').scrollIntoViewIfNeeded();
  const before = (await link('Song 65').boundingBox())!.y;
  await link('Song 65').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Song 65');
  expect((await link('Song 65').boundingBox())!.y).toBe(before);
  await expect(menu(page).getByText(/^Liederfunke/)).toBeInViewport({ ratio: 1 });
});

test('stays hidden on every page until it is shown again', async ({ page }) => {
  await page.goto('/');
  await expect(burger(page)).toHaveAttribute('aria-expanded', 'true');
  await burger(page).click();
  await expect(menu(page)).toHaveCount(0);
  await expect(burger(page)).toHaveAttribute('aria-expanded', 'false');
  await page.reload();
  await expect(page.getByRole('searchbox')).toHaveCount(1);
  await expect(menu(page)).toHaveCount(0);
  await openFromHome(page, 'Angels');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Angels');
  await expect(menu(page)).toHaveCount(0);
  await burger(page).click();
  await expect(menu(page)).toBeVisible();
});

test('covers the page again when the window gets narrow', async ({ page }) => {
  await page.goto('/');
  await expect(menu(page)).toBeVisible();
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(menu(page)).toHaveCount(0);
  await burger(page).click();
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
});

test('is there for followers too', async ({ page }) => {
  await page.goto('/?session=11111111-1111-4111-8111-111111111111');
  await expect(page.getByText('Waiting for the leader')).toBeVisible();
  await menu(page).getByRole('link', { name: 'Dance' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Leave session' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dance');
});

test.describe('with the example songs', () => {
  test.beforeEach(async ({ page }) => {
    await page.unroute('**/songs.json');
  });

  test('stops the music and resets the key when another song is opened', async ({ page }) => {
    await page.goto('/songs/jingle-bells');
    await page.getByRole('button', { name: 'Key and tempo' }).click();
    await page.getByRole('button', { name: 'Raise the key' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await menu(page)
      .getByRole('link', { name: /Stille Nacht/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stille Nacht, Heilige Nacht');
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Key and tempo' }).click();
    await expect(page.getByRole('button', { name: 'Original key and tempo' })).toBeDisabled();
  });
});
