import { expect, Page, test } from '@playwright/test';

const inVerse = (page: Page) => page.getByRole('slider', { name: 'Position in the verse' });
const inSong = (page: Page) => page.getByRole('slider', { name: 'Position in the song' });
const percent = async (page: Page, slider = inSong(page)) => Number(await slider.inputValue());

test('shows and moves the position in the whole song', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  await inSong(page).fill('50');
  await expect(page.getByText('Verse 2 of 3')).toBeVisible();
  expect(await percent(page, inVerse(page))).toBeCloseTo(50, 0);
  await page.getByRole('button', { name: 'Next verse' }).click();
  await expect.poll(() => percent(page)).toBeCloseTo(66.7, 0);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('.sounding').first()).toBeVisible({ timeout: 15_000 });
  await inSong(page).fill('40');
  await expect(page.getByText('Verse 2 of 3')).toBeVisible();
  await expect.poll(() => percent(page)).toBeGreaterThan(41);
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});

test('counts the refrain after the last verse', async ({ page }) => {
  await page.goto('/songs/il-est-ne-le-divin-enfant');
  await inSong(page).fill('99');
  await expect(page.locator('app-player-bar .verse')).toHaveText('Refrain');
  expect(await percent(page, inVerse(page))).toBeGreaterThan(80);
  expect(await percent(page)).toBeCloseTo(99, 0);
});

test('both positions are easy to touch', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  for (const slider of [inSong(page), inVerse(page)])
    expect((await slider.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
