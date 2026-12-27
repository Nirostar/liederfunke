import { Page } from '@playwright/test';

/** Replaces the prelude in the song files that the server delivers. */
export async function useSongPrelude(page: Page, value: string) {
  const escaped = JSON.stringify(value).slice(1, -1);
  await page.route('**/songs.json', async (route) => {
    const response = await route.fetch();
    const text = await response.text();
    await route.fulfill({
      response,
      body: text.replaceAll('% prelude: LAST_LINE', `% prelude: ${escaped}`),
    });
  });
}
