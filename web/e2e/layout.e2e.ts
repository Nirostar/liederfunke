import { expect, test } from '@playwright/test';
import { exampleSongs } from './example-songs';
import { useCategories } from './categories';

for (const song of exampleSongs) {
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

for (const colorScheme of ['light', 'dark'] as const)
  test(`the ${colorScheme} menu fits the screen`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme });
    await useCategories(page);
    await page.route('**/newer-release.json', (route) =>
      route.fulfill({ json: { version: '9.1.0' } }),
    );
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const panel = page.locator('.panel');
    await expect.poll(async () => (await panel.boundingBox())?.x).toBeCloseTo(0, 0);
    await panel.getByText('Weihnachtslieder').click();
    await expect(panel.getByRole('link', { name: 'Bells' })).toBeVisible();
    await expect(panel.getByRole('link', { name: /Version/ })).toBeInViewport({ ratio: 1 });
    const targets = await panel
      .locator('button:visible, summary, a:visible')
      .evaluateAll((all) => all.map((target) => target.getBoundingClientRect().height));
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44);
    expect(
      await panel.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(0);
    await page.screenshot({ path: testInfo.outputPath('page.png') });
  });
