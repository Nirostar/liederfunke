import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { useCategories } from './categories';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });
const titles = (page: Page) => page.locator('.song-title');

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect
    .poll(async () => (await menu(page).locator('.panel').boundingBox())?.x)
    .toBeCloseTo(0, 0);
}

test.beforeEach(async ({ page }) => useCategories(page));

test('lists a category from the menu and marks it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('dance');
  await expect(titles(page)).toHaveText(['Dance']);
  await openMenu(page);
  await expect(menu(page).locator('[aria-current]')).toHaveText('All songs');
  await expect(menu(page).getByRole('listitem')).toHaveCount(4);
  await menu(page).getByRole('button', { name: 'Weihnachtslieder' }).click();
  await expect(menu(page)).toBeHidden();
  await expect(titles(page)).toHaveText(['Angels', 'Bells']);
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.getByRole('radio', { name: 'Weihnachtslieder' })).toBeChecked();
  await expect(page.locator('label', { hasText: 'Weihnachtslieder' })).toBeInViewport({ ratio: 1 });
  await openMenu(page);
  await expect(menu(page).locator('[aria-current]')).toHaveText('Weihnachtslieder');
  await menu(page).getByRole('button', { name: 'All songs' }).click();
  await expect(titles(page)).toHaveCount(4);
});

const waysToClose: Record<string, (page: Page) => Promise<void>> = {
  'the button': (page) => menu(page).getByRole('button', { name: 'Close menu' }).click(),
  'a tap beside it': (page) =>
    page.touchscreen.tap(page.viewportSize()!.width - 20, page.viewportSize()!.height / 2),
  Escape: (page) => page.keyboard.press('Escape'),
  'a swipe': async (page) => {
    const client = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x === undefined ? [] : [{ x, y: 400 }],
      });
    await touch('touchStart', 280);
    for (let x = 260; x >= 60; x -= 20) {
      await touch('touchMove', x);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd');
  },
};
for (const [way, close] of Object.entries(waysToClose))
  test(`closes with ${way}`, async ({ page }) => {
    await page.goto('/');
    const opener = page.getByRole('button', { name: 'Menu', exact: true });
    await openMenu(page);
    await expect(opener).toHaveAttribute('aria-expanded', 'true');
    await close(page);
    await expect(menu(page)).toBeHidden();
    await expect(opener).toHaveAttribute('aria-expanded', 'false');
    await expect(opener).toBeFocused();
    await expect(titles(page)).toHaveCount(4);
  });

test('opens at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
});

test('offers only all songs without categories', async ({ page }) => {
  await page.route('**/songs.json', (route) =>
    route.fulfill({ json: [{ id: 'a', abc: 'X:1\nT:Alone\nK:C\nC4|]\n' }] }),
  );
  await page.goto('/');
  await expect(titles(page)).toHaveText(['Alone']);
  await openMenu(page);
  await expect(menu(page).getByRole('navigation').getByRole('button')).toHaveText(['All songs']);
  await expect(menu(page).getByRole('heading')).toHaveCount(0);
});

test('is not there while a person waits for the leader', async ({ page }) => {
  await page.goto('/?session=11111111-1111-4111-8111-111111111111');
  await expect(page.getByText('Waiting for the leader')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveCount(0);
});

test('shows its version, also when nobody knows the newest one', async ({ page }) => {
  await page.route('**/newer-release.json', (route) => route.abort());
  await page.goto('/');
  await openMenu(page);
  await expect(menu(page).getByText(`Liederfunke ${version}`)).toBeInViewport();
  await expect(menu(page).getByRole('link')).toHaveCount(0);
});

test('links to the changes of a newer version', async ({ page }) => {
  await page.route('**/newer-release.json', (route) =>
    route.fulfill({ json: { version: '9.1.0' } }),
  );
  await page.goto('/');
  await openMenu(page);
  await expect(
    menu(page).getByRole('link', { name: 'Version 9.1.0 is available' }),
  ).toHaveAttribute('href', 'https://github.com/Nirostar/liederfunke/releases/tag/v9.1.0');
});
