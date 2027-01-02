import { expect, type Page } from '@playwright/test';
import { openPhoneMenu } from './menu';
import { button, createAccount, openPeople, readLink, test } from './songbook';

const sheet = (page: Page) => page.getByRole('dialog', { name: 'Wish list' });
const wishes = (page: Page) => sheet(page).getByRole('listitem');

async function openWishes(page: Page) {
  const menu = await openPhoneMenu(page);
  await menu.getByRole('button', { name: 'Wish list' }).click();
}

async function addWish(page: Page, text: string) {
  await sheet(page).getByRole('textbox').fill(text);
  await page.keyboard.press('Enter');
  await expect(sheet(page).getByRole('textbox')).toHaveValue('');
}

test('shares wishes with the names of their authors', async ({ page, newPhone, songbook }) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  await openPeople(page);
  const invitation = await readLink(page, 'Invite somebody');
  await openWishes(page);
  await expect(sheet(page).getByRole('textbox')).toBeFocused();
  await addWish(page, 'Bella ciao');
  await expect(wishes(page)).toHaveText([/Bella ciao\s*by Ada/]);

  const ben = await newPhone();
  await createAccount(ben, invitation, 'Ben');
  await openWishes(ben);
  await addWish(ben, 'Kalinka');
  await expect(wishes(ben)).toHaveText([/Kalinka\s*by Ben/, /Bella ciao\s*by Ada/]);
  await expect(wishes(ben).getByRole('button')).toHaveCount(1);

  await page.reload();
  await openWishes(page);
  await button(page, 'Remove “Kalinka”').click();
  await expect(wishes(page)).toHaveText([/Bella ciao/]);
});

test('keeps a wish without reception and sends it later', async ({ page, songbook }) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  await page.context().setOffline(true);
  await openWishes(page);
  await addWish(page, 'Bella ciao');
  await expect(wishes(page)).toHaveText([/Bella ciao\s*Not sent yet/]);
  await expect(sheet(page).getByRole('alert')).toContainText('connection');
  await page.context().setOffline(false);
  await expect(wishes(page)).toHaveText([/Bella ciao\s*by Ada/]);
  await expect(sheet(page).getByRole('alert')).toBeEmpty();
  await page.reload();
  await openWishes(page);
  await expect(wishes(page)).toHaveText([/Bella ciao\s*by Ada/]);
});

test('takes over the words of a search that found nothing', async ({ page, songbook }) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  const offer = button(page, 'Put on the wish list');
  await page.getByRole('searchbox').fill('jingle');
  await expect(page.locator('.song-title')).toHaveText(['Jingle Bells']);
  await expect(offer).toHaveCount(0);
  await page.getByRole('searchbox').fill('bella');
  await offer.click();
  await expect(sheet(page).getByRole('textbox')).toHaveValue('bella');
  await button(page, 'Done').click();
  await openWishes(page);
  await expect(sheet(page).getByRole('textbox')).toHaveValue('bella');
});

test('offers no wish list to visitors', async ({ page, songbook }) => {
  await page.goto(songbook.address);
  await page.getByRole('searchbox').fill('bella');
  await expect(page.getByRole('main').getByText('No song contains “bella”.')).toBeVisible();
  await expect(button(page, 'Put on the wish list')).toHaveCount(0);
  const menu = await openPhoneMenu(page);
  await expect(menu.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Wish list' })).toHaveCount(0);
});

test('empties the field even if it is confirmed before the next drawing', async ({
  page,
  songbook,
}) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  await openWishes(page);
  const field = sheet(page).getByRole('textbox');
  await field.evaluate((input: HTMLInputElement) => {
    input.value = 'Bella ciao';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.form!.requestSubmit();
  });
  await expect(wishes(page)).toHaveText([/Bella ciao\s*by Ada/]);
  await expect(field).toHaveValue('');
});
