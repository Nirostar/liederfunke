import { expect, test } from '@playwright/test';

const SONGS = [
  'es-ist-ein-ros-entsprungen',
  'ihr-kinderlein-kommet',
  'jingle-bells',
  'o-tannenbaum',
  'stille-nacht',
];

for (const song of SONGS) {
  for (const view of ['Notes', 'Lyrics']) {
    test(`${song} fits the screen as ${view.toLowerCase()}`, async ({ page }, testInfo) => {
      await page.goto(`/songs/${song}`);
      await page.getByText(view, { exact: true }).click();
      await expect(
        page.locator(view === 'Notes' ? 'app-notation svg' : 'app-lyrics section').first(),
      ).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      await page.screenshot({ path: testInfo.outputPath('page.png') });
    });
  }
}
