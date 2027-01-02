import { expect, type Page } from '@playwright/test';
import { openPhoneMenu } from './menu';
import {
  button,
  createAccount,
  fillSignIn,
  openPeople,
  PASSWORD,
  readLink,
  songsInMenu,
  test,
} from './songbook';
import { untilStoredOnPhone } from './stored-app';

const ALL_SONGS = ['Jingle Bells', 'O Tannenbaum', 'Stille Nacht, Heilige Nacht'];
const PUBLIC_SONGS = ['Jingle Bells'];
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

/** Everything that the browser keeps of the songs. */
const savedSongs = (page: Page) =>
  page.evaluate(async () => {
    const texts = [JSON.stringify(localStorage), JSON.stringify(sessionStorage)];
    for (const name of await caches.keys()) {
      const saved = await (await caches.open(name)).match('/songs.json');
      if (saved) texts.push(await saved.text());
    }
    return texts.join('\n');
  });

async function signOut(page: Page) {
  const menu = await openPhoneMenu(page);
  await menu.getByRole('button', { name: /^Sign out/ }).click();
  await expect(menu.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}

test('creates the first account with the link from the log', async ({ page, songbook }) => {
  const link = songbook.firstLink;
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'First account' })).toBeVisible();
  await createAccount(page, link, 'Ada');
  await expect(page).toHaveURL(songbook.address);
  await expect.poll(() => songsInMenu(page)).toEqual(ALL_SONGS);
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.getByText('already used or has expired')).toBeVisible();
});

test('signs in without leaving the page', async ({ page, newPhone, songbook }) => {
  await createAccount(await newPhone(), songbook.firstLink, 'Ada');
  await page.goto(`${songbook.address}songs/jingle-bells`);
  await expect(title(page, 'Jingle Bells')).toBeVisible();
  expect(await songsInMenu(page)).toEqual(PUBLIC_SONGS);
  const menu = await openPhoneMenu(page);
  await menu.getByRole('button', { name: 'Sign in' }).click();
  await expect(menu).toHaveCount(0);
  await fillSignIn(page, 'Ada', 'wrong password');
  await expect(page.getByText('User name and password do not match')).toBeVisible();
  await fillSignIn(page, 'ada');
  await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeHidden();
  await expect(page).toHaveURL(/\/songs\/jingle-bells$/);
  await expect(title(page, 'Jingle Bells')).toBeVisible();
  await expect.poll(() => songsInMenu(page)).toEqual(ALL_SONGS);
});

test('marks private and public songs', async ({ page, songbook }) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  for (const [song, mark] of [
    ['Stille Nacht', 'Private'],
    ['Jingle Bells', 'Public'],
  ]) {
    await page.goto(songbook.address);
    await page.getByRole('searchbox').fill(song);
    const found = page.getByRole('link', { name: song });
    await expect(found.getByRole('img', { name: mark })).toHaveAttribute('title', mark);
    await found.click();
    await expect(page.getByRole('main').getByText(mark, { exact: true })).toBeVisible();
    const menu = await openPhoneMenu(page);
    const entry = menu.getByRole('link', { name: song }).filter({ visible: true });
    await expect(entry.getByRole('img', { name: mark })).toBeVisible();
  }
});

test('offers to sign in for a song that is missing, and then opens it', async ({
  page,
  newPhone,
  songbook,
}) => {
  await createAccount(await newPhone(), songbook.firstLink, 'Ada');
  await page.goto(`${songbook.address}songs/stille-nacht`);
  await expect(page.getByText('or you need an account')).toBeVisible();
  await button(page, 'Sign in').click();
  await fillSignIn(page, 'Ada');
  await expect(title(page, 'Stille Nacht')).toBeVisible();
  await signOut(page);
  await expect(page.getByText('or you need an account')).toBeVisible();
  await expect(title(page, 'Stille Nacht')).toHaveCount(0);
});

test('stops a private song when somebody signs out', async ({ page, songbook }) => {
  await page.addInitScript(() => {
    const sounding = new Set<AudioBufferSourceNode>();
    Object.assign(window, { sounding });
    const { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...args) {
      sounding.add(this);
      start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      sounding.delete(this);
      stop.apply(this, args);
    };
  });
  const sounding = () =>
    page.evaluate(() => (window as unknown as { sounding: Set<unknown> }).sounding.size);
  await createAccount(page, songbook.firstLink, 'Ada');
  await page.goto(`${songbook.address}songs/stille-nacht`);
  await button(page, 'Play').click();
  await expect.poll(sounding, { timeout: 15_000 }).toBeGreaterThan(0);
  await signOut(page);
  await expect(page.getByText('or you need an account')).toBeVisible();
  await expect.poll(sounding).toBe(0);
});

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

test('invites people, who choose a name that is still free', async ({
  page,
  newPhone,
  songbook,
}) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  await openPeople(page);
  await button(page, 'Invite somebody').click();
  await expect(page.getByRole('img', { name: 'QR code of the link' })).toBeVisible();
  const link = await page.getByRole('textbox', { name: 'Link' }).inputValue();
  const phone = await newPhone();
  await phone.goto(link);
  await phone.getByLabel('User name').fill('ADA');
  await phone.getByLabel('New password').fill(PASSWORD);
  await button(phone, 'Create account').click();
  await expect(phone.getByText('Somebody already uses this name')).toBeVisible();
  await phone.getByLabel('User name').fill('Ben');
  await button(phone, 'Create account').click();
  await expect(phone).toHaveURL(songbook.address);
  await expect.poll(() => songsInMenu(phone)).toEqual(ALL_SONGS);
  const menu = await openPhoneMenu(phone);
  await expect(menu.getByRole('button', { name: 'Sign out Ben' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'People' })).toHaveCount(0);
  await phone.goto(`${songbook.address}people`);
  await expect(phone.getByText('Only administrators')).toBeVisible();
});

test('manages people', async ({ page, newPhone, songbook }) => {
  await createAccount(page, songbook.firstLink, 'Ada');
  await openPeople(page);
  const ben = await newPhone();
  await createAccount(ben, await readLink(page, 'Invite somebody'), 'Ben');
  await page.reload();

  await page.getByText('Ada', { exact: true }).click();
  await button(page, 'Remove as administrator').click();
  await expect(page.getByText('This is the only administrator')).toBeVisible();

  await page.getByText('Ben', { exact: true }).click();
  const link = await readLink(page, 'Link for a new password');
  const other = await newPhone();
  await other.goto(link);
  await expect(other.getByLabel('User name')).toHaveValue('Ben');
  await other.getByLabel('New password').fill('a new password');
  await button(other, 'Save password').click();
  await expect(other).toHaveURL(songbook.address);

  await ben.reload();
  await expect(ben.getByText('You are no longer signed in')).toBeVisible();
  expect(await songsInMenu(ben)).toEqual(PUBLIC_SONGS);
  await button(ben, 'Sign in').click();
  await fillSignIn(ben, 'Ben', 'a new password');
  await expect.poll(() => songsInMenu(ben)).toEqual(ALL_SONGS);

  await button(page, 'Block').click();
  await expect(page.getByText('Blocked', { exact: true })).toBeVisible();
  await other.reload();
  await expect(other.getByText('You are no longer signed in')).toBeVisible();
  await button(other, 'Sign in').click();
  await fillSignIn(other, 'Ben', 'a new password');
  await expect(other.getByText('This account is blocked')).toBeVisible();
});

test.describe('with the stored app', () => {
  test.use({ serviceWorkers: 'allow' });

  test('opens hidden songs without reception, and forgets them after signing out', async ({
    page,
    songbook,
  }) => {
    await createAccount(page, songbook.firstLink, 'Ada');
    await untilStoredOnPhone(page);
    await page.reload();
    await expect.poll(() => savedSongs(page)).toContain('Stille Nacht');
    await page.context().setOffline(true);
    await page.goto(`${songbook.address}songs/stille-nacht`);
    await expect(title(page, 'Stille Nacht')).toBeVisible({ timeout: 9000 });
    await expect(page.getByText('You are no longer signed in')).toBeHidden();

    await page.context().setOffline(false);
    await signOut(page);
    await expect.poll(() => savedSongs(page)).toContain('Jingle Bells');
    expect(await savedSongs(page)).not.toMatch(/Stille Nacht|Tannenbaum/);
    await page.context().setOffline(true);
    await page.goto(songbook.address);
    await expect.poll(() => songsInMenu(page), { timeout: 9000 }).toEqual(PUBLIC_SONGS);
  });
});
