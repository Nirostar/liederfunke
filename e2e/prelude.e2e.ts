import { expect, Page, test } from '@playwright/test';
import { useSongPrelude } from './song-prelude';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const position = (page: Page) => page.getByRole('slider', { name: 'Position in the verse' });
const prelude = (page: Page) => page.getByText('Prelude', { exact: true });
const sounding = (page: Page) => page.locator('.sounding');

async function startPrelude(page: Page, song = 'ihr-kinderlein-kommet') {
  await page.goto(`/songs/${song}`);
  await button(page, 'Play').click();
  await expect(prelude(page)).toBeVisible({ timeout: 15_000 });
}

test('plays the last line before the first verse, but not before the second', async ({ page }) => {
  await startPrelude(page);
  const start = Date.now();
  await expect(sounding(page)).toHaveCount(0);
  expect(Number(await position(page).inputValue())).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);

  await expect(page.getByText('Verse 1 of 3')).toBeVisible({ timeout: 10_000 });
  const seconds = (Date.now() - start) / 1000;
  expect(seconds).toBeGreaterThan(5);
  expect(seconds).toBeLessThan(8);
  await expect(sounding(page)).toHaveCount(1);
  expect(Number(await position(page).inputValue())).toBeLessThan(10);

  await position(page).fill('97');
  await expect(page.getByText('Verse 2 of 3')).toBeVisible({ timeout: 8_000 });
  await expect(prelude(page)).toBeHidden();
  await expect(sounding(page)).toHaveCount(1);
});

test('starts the prelude again after a pause', async ({ page }) => {
  await startPrelude(page);
  await button(page, 'Pause').click();
  await expect(prelude(page)).toBeHidden();
  await page.waitForTimeout(500);
  await expect(sounding(page)).toHaveCount(0);
  await button(page, 'Play').click();
  await expect(prelude(page)).toBeVisible();
});

test('skips the prelude when the position changes', async ({ page }) => {
  await startPrelude(page);
  await position(page).fill('50');
  await expect(prelude(page)).toBeHidden();
  await expect(sounding(page)).toHaveCount(1);
  await expect.poll(async () => Number(await position(page).inputValue())).toBeGreaterThan(51);
});

test('skips the prelude when another verse is chosen', async ({ page }) => {
  await startPrelude(page);
  await button(page, 'Next verse').click();
  await expect(page.getByText('Verse 2 of 3')).toBeVisible();
  await expect(prelude(page)).toBeHidden();
  await expect(sounding(page)).toHaveCount(1);
});

test('plays no prelude when starting within the song', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  await position(page).fill('50');
  await button(page, 'Play').click();
  await expect(sounding(page)).toHaveCount(1, { timeout: 15_000 });
  await expect(prelude(page)).toBeHidden();
});

test('continues with the prelude when the tempo changes', async ({ page }) => {
  await startPrelude(page);
  await button(page, 'Key, tempo and size').click();
  await page.getByRole('slider', { name: 'Tempo' }).fill('150');
  await button(page, 'Done').click();
  await expect(prelude(page)).toBeVisible();
  await expect(sounding(page)).toHaveCount(1, { timeout: 8_000 });
});

test('turns the prelude off until the song is closed', async ({ page }) => {
  const choice = page.getByRole('checkbox', { name: 'Play a prelude' });
  await page.goto('/songs/jingle-bells');
  await button(page, 'Key, tempo and size').click();
  await choice.uncheck();
  await button(page, 'Done').click();
  await button(page, 'Play').click();
  await expect(sounding(page)).toHaveCount(1, { timeout: 15_000 });
  await expect(prelude(page)).toBeHidden();

  await page.getByRole('link', { name: 'Back to all songs' }).click();
  await page.getByRole('link', { name: /Jingle Bells/ }).click();
  await button(page, 'Key, tempo and size').click();
  await expect(choice).toBeChecked();
});

test('plays the prelude of the song file without showing its notes', async ({ page }) => {
  await useSongPrelude(page, '"G"G2|');
  await page.goto('/songs/ihr-kinderlein-kommet');
  await expect(page.locator('app-notation .abcjs-staff')).toHaveCount(4);
  await button(page, 'Play').click();
  await expect(prelude(page)).toBeVisible({ timeout: 15_000 });
  await expect(sounding(page)).toHaveCount(1, { timeout: 2_000 });
});

test('plays no prelude when the song file asks for none', async ({ page }) => {
  await useSongPrelude(page, 'NONE');
  await page.goto('/songs/ihr-kinderlein-kommet');
  await button(page, 'Play').click();
  await expect(sounding(page)).toHaveCount(1, { timeout: 15_000 });
  await expect(prelude(page)).toBeHidden();
  await button(page, 'Key, tempo and size').click();
  await expect(page.getByRole('checkbox', { name: 'Play the melody' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Play a prelude' })).toHaveCount(0);
});
