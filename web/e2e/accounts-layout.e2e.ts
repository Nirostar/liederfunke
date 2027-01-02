import { expect, type Page, type TestInfo } from '@playwright/test';
import { button, createAccount, openPeople, test } from './songbook';

async function expectToFit(page: Page, testInfo: TestInfo, name: string) {
  const overflow = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('dialog[open]')].map(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  );
  expect(Math.max(...overflow), name).toBeLessThanOrEqual(0);
  const targets = await page
    .locator('button, a, summary, input:not([type=checkbox]), label:has(input)')
    .filter({ visible: true })
    .evaluateAll((all) =>
      all.map((target) => [target.textContent, target.getBoundingClientRect().height] as const),
    );
  expect(
    targets.filter(([, height]) => height < 44),
    name,
  ).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
}

for (const colorScheme of ['light', 'dark'] as const)
  for (const language of ['en', 'de'])
    test.describe(`${colorScheme} ${language}`, () => {
      test.use({ colorScheme });

      test('pages for accounts fit the screen', async ({ page, songbook }, testInfo) => {
        const showIn = async (language: string) => {
          await page.evaluate(
            (code) => localStorage.setItem('liederfunke.language', JSON.stringify(code)),
            language,
          );
          await page.reload();
          await expect(page.locator(`html[lang=${language}]`)).toBeAttached();
        };
        const fields = page.locator('app-credentials-form input[type=password]');
        await page.goto(songbook.address);
        await showIn(language);
        await page.getByRole('button', { name: /^Menu|^Menü/ }).click();
        await page.locator('app-account-menu button').click();
        await expect(fields).toBeVisible();
        await expect(page.locator('.panel')).toBeHidden();
        await expectToFit(page, testInfo, 'sign-in');
        await page.goto(songbook.firstLink);
        await expect(fields).toBeVisible();
        await expectToFit(page, testInfo, 'first-account');
        await showIn('en');
        await createAccount(page, songbook.firstLink, 'Donaudampfschifffahrtskapitän');
        await openPeople(page);
        await showIn(language);
        await page.locator('app-people-list summary').click();
        await expect(page.locator('app-people-list details button')).toHaveCount(3);
        await expectToFit(page, testInfo, 'people');
        await page.locator('app-people-list > button').click();
        await expect(page.locator('app-qr-code')).toBeVisible();
        await expectToFit(page, testInfo, 'invitation');
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: /^Menu|^Menü/ }).click();
        await expect.poll(async () => (await page.locator('.panel').boundingBox())?.x).toBe(0);
        await expectToFit(page, testInfo, 'menu');
        await page.locator('.menu-entry', { hasText: /^\s*(Wish list|Wunschliste)/ }).click();
        const wishes = page.locator('app-wish-sheet dialog[open]');
        for (const wish of [
          'Kalinka',
          'Donaudampfschifffahrtsgesellschaftskapitänslied'.repeat(2),
        ]) {
          await wishes.locator('input').fill(wish);
          await page.keyboard.press('Enter');
        }
        await expect(wishes.locator('li')).toHaveCount(2);
        await expectToFit(page, testInfo, 'wishes');
      });
    });

test('the message about an ended sign-in fits the screen', async ({ page, songbook }, testInfo) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  await page.context().clearCookies();
  await page.reload();
  await expect(button(page, 'Sign in')).toBeVisible();
  await expectToFit(page, testInfo, 'ended');
});
