import { expect, type Page, test } from '@playwright/test';
import { useCategories } from './categories';

test.use({ viewport: { width: 1280, height: 800 }, isMobile: false });

const menu = (page: Page) => page.getByRole('complementary', { name: 'Menu' });
const burger = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });
const titles = (page: Page) => page.locator('.song-title');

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

test('stays beside the list and lists a category', async ({ page }) => {
  await page.route('**/newer-release.json', (route) =>
    route.fulfill({ json: { version: '9.1.0' } }),
  );
  await page.goto('/');
  await expect(menu(page).getByRole('link', { name: 'Version 9.1.0 is available' })).toBeVisible();
  await expectPageBesideMenu(page);
  await menu(page).getByRole('button', { name: 'Weihnachtslieder' }).click();
  await expect(titles(page)).toHaveText(['Angels', 'Bells']);
  await expect(menu(page).locator('[aria-current]')).toHaveText('Weihnachtslieder');
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`stays beside a song and leads back to a category, ${colorScheme}`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await expect(titles(page)).toHaveCount(4);
    await page.screenshot({ path: testInfo.outputPath('list.png') });
    await page.getByRole('link', { name: /Angels/ }).click();
    await expect(page.locator('app-notation svg').first()).toBeVisible();
    await expectPageBesideMenu(page);
    await page.screenshot({ path: testInfo.outputPath('song.png') });
    await menu(page).getByRole('button', { name: 'Weihnachtslieder' }).click();
    await expect(titles(page)).toHaveText(['Angels', 'Bells']);
  });

test('stays hidden on every page until it is shown again', async ({ page }) => {
  await page.goto('/');
  await expect(burger(page)).toHaveAttribute('aria-expanded', 'true');
  await burger(page).click();
  await expect(menu(page)).toHaveCount(0);
  await expect(burger(page)).toHaveAttribute('aria-expanded', 'false');
  await page.reload();
  await expect(titles(page)).toHaveCount(4);
  await expect(menu(page)).toHaveCount(0);
  await page.getByRole('link', { name: /Angels/ }).click();
  await expect(page.getByRole('link', { name: 'Back to all songs' })).toBeVisible();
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

test('is not there for followers', async ({ page }) => {
  await page.goto('/?session=11111111-1111-4111-8111-111111111111');
  await expect(page.getByText('Waiting for the leader')).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
  await expect(burger(page)).toHaveCount(0);
});
