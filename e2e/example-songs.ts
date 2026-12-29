import { readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';

export const exampleSongs = readdirSync('songs')
  .filter((name) => name.endsWith('.abc'))
  .map((name) => name.replace('.abc', ''));

/** Finds a song on the home page and opens it. */
export async function openFromHome(page: Page, song: string) {
  await page.getByRole('searchbox').fill(song);
  await page.getByRole('link', { name: song }).click();
}
