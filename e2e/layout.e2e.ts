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

test('many categories fit the screen in one row', async ({ page }) => {
  await useCategories(page);
  await page.goto('/songs');
  const labels = page.getByRole('group', { name: 'Category' }).locator('label');
  await expect(labels).toHaveCount(5);
  const boxes = await labels.evaluateAll((all) =>
    all.map((label) => label.getBoundingClientRect()).map(({ y, height }) => ({ y, height })),
  );
  expect(new Set(boxes.map(({ y }) => y)).size).toBe(1);
  expect(Math.min(...boxes.map(({ height }) => height))).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
  await labels.last().click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('link', { name: /Angels/ }).click();
  await page.getByRole('link', { name: 'Back to all songs' }).click();
  await expect(labels.last()).toBeInViewport({ ratio: 1 });
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`the ${colorScheme} menu fits the screen`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme });
    await useCategories(page);
    await page.route('**/newer-release.json', (route) =>
      route.fulfill({ json: { version: '9.1.0' } }),
    );
    await page.goto('/songs');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const panel = page.locator('.panel');
    await expect.poll(async () => (await panel.boundingBox())?.x).toBeCloseTo(0, 0);
    await panel.getByText('Weihnachtslieder').click();
    await expect(panel.getByRole('link', { name: 'Bells' })).toBeVisible();
    await expect(panel.getByRole('link', { name: /Version/ })).toBeInViewport({ ratio: 1 });
    const targets = await panel
      .locator('button, summary, a:visible')
      .evaluateAll((all) => all.map((target) => target.getBoundingClientRect().height));
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44);
    expect(
      await panel.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(0);
    await page.screenshot({ path: testInfo.outputPath('page.png') });
  });
