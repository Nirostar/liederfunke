import type { Page } from '@playwright/test';

const song = (title: string, category: string) => ({
  id: title.toLowerCase(),
  abc: `X:1\nT:${title}\nC:traditional\n${category}M:4/4\nL:1/4\nK:C\nC4|]\nw:la\n`,
});

/** Four songs, of which one has two categories and one has none. */
export async function useCategories(page: Page) {
  const songs = [
    song('Angels', '% category: Weihnachtslieder, Kirchenlieder\n'),
    song('Bells', '% category: weihnachtslieder\n'),
    song('Campfire', '% category: Pfadfinderlieder, Kinderlieder\n'),
    song('Dance', ''),
  ];
  await page.route('**/songs.json', (route) => route.fulfill({ json: songs }));
}
