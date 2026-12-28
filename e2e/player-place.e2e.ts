import { expect, Page, test } from '@playwright/test';

const player = (page: Page) => page.locator('app-player-bar');
const bottomOf = async (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => Math.round(element.getBoundingClientRect().bottom));
const isBehindTopBar = async (page: Page) =>
  (await bottomOf(page, 'app-player-bar')) <= (await bottomOf(page, 'app-song-page > header'));
const isBelowTopBar = async (page: Page) =>
  player(page).evaluate(
    (bar) =>
      Math.abs(
        bar.getBoundingClientRect().top -
          document.querySelector('app-song-page > header')!.getBoundingClientRect().bottom,
      ) < 1,
  );

async function openLongSong(page: Page): Promise<void> {
  await page.setViewportSize({ width: 360, height: 500 });
  await page.goto('/songs/il-est-ne-le-divin-enfant');
  await page.getByText('Lyrics', { exact: true }).click();
  await expect(page.locator('app-lyrics section').first()).toBeVisible();
  await page.mouse.move(180, 400);
}

test('the player starts above the title and covers nothing', async ({ page }) => {
  await openLongSong(page);
  expect(await isBelowTopBar(page)).toBe(true);
  const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  expect(title.y).toBeGreaterThanOrEqual(await bottomOf(page, 'app-player-bar'));
});

test('the player leaves when reading on and returns when scrolling back', async ({ page }) => {
  await openLongSong(page);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => isBehindTopBar(page)).toBe(true);
  await page.mouse.wheel(0, -60);
  await expect.poll(() => isBelowTopBar(page)).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await page.mouse.wheel(0, 60);
  await expect.poll(() => isBehindTopBar(page)).toBe(true);
  await page.getByRole('button', { name: 'Play' }).focus();
  await expect.poll(() => isBelowTopBar(page)).toBe(true);
});

test('the player stays while the page scrolls along with the music', async ({ page }) => {
  await openLongSong(page);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('.sounding').first()).toBeVisible({ timeout: 15_000 });
  await page.getByRole('slider', { name: 'Position in the song' }).fill('45');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await page.waitForTimeout(1200);
  expect(await isBelowTopBar(page)).toBe(true);
  const sounding = (await page.locator('.sounding').first().boundingBox())!;
  expect(sounding.y).toBeGreaterThanOrEqual(await bottomOf(page, 'app-player-bar'));
});

test('nothing of the song covers the returned player', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  await page.goto('/songs/stille-nacht');
  await expect(page.locator('app-notation svg')).toBeVisible();
  await page.mouse.move(180, 400);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => isBehindTopBar(page)).toBe(true);
  await page.mouse.wheel(0, -60);
  await expect.poll(() => isBelowTopBar(page)).toBe(true);
  const covered = await player(page).evaluate((bar) => {
    const { top, bottom, width } = bar.getBoundingClientRect();
    const covering: string[] = [];
    for (let y = top + 2; y < bottom; y += 6)
      for (let x = 2; x < width; x += 6) {
        const found = document.elementFromPoint(x, y);
        if (!found || !bar.contains(found)) covering.push(found?.tagName ?? 'nothing');
      }
    return covering;
  });
  expect(covered).toEqual([]);
});
