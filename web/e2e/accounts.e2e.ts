import { expect } from '@playwright/test';
import { openPhoneMenu } from './menu';
import { fillSignIn, test } from './songbook';

test('names the right address when signing in is not possible at this one', async ({
  page,
  songbook,
}) => {
  await page.goto(songbook.address.replace('localhost', '127.0.0.1'));
  const menu = await openPhoneMenu(page);
  await menu.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('link', { name: songbook.address })).toBeVisible();
  await expect(page.getByLabel('User name')).toHaveCount(0);
});

test('says so when the server cannot be reached', async ({ page, songbook }) => {
  await page.goto(songbook.address);
  await expect(page.getByRole('searchbox')).toBeVisible();
  const menu = await openPhoneMenu(page);
  await menu.getByRole('button', { name: 'Sign in' }).click();
  await songbook.stop();
  await fillSignIn(page, 'Ada');
  await expect(page.getByText('No connection to the songbook server')).toBeVisible();
});
