import { expect, type Page } from '@playwright/test';
import { openFromHome } from './example-songs';
import { goHome } from './menu';
import { button, createAccount, fillSignIn, songsInMenu, test } from './songbook';

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const storage = (page: Page) =>
  page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage));

async function startSession(page: Page) {
  await page.getByRole('button', { name: /^Sing together/ }).click();
  await button(page, 'Start a session').click();
  const invitation = await page.getByRole('textbox', { name: 'Invitation' }).inputValue();
  const lead = await page.getByLabel('Link for the lead').inputValue();
  await button(page, 'Done').click();
  return { invitation, lead };
}

test('guests see a hidden song only while it is open in the session', async ({
  page: leader,
  newPhone,
  songbook,
}) => {
  await createAccount(leader, songbook.firstLink, 'Ada');
  const { invitation } = await startSession(leader);
  const guest = await newPhone();
  await guest.goto(invitation);
  await openFromHome(leader, 'Stille Nacht');
  await expect(title(guest, 'Stille Nacht')).toBeVisible();
  expect(await songsInMenu(guest)).toEqual(['Jingle Bells']);
  expect(await songsInMenu(guest, 'Stille')).toEqual([]);
  expect(await storage(guest)).not.toMatch(/stille/i);

  await goHome(leader);
  await openFromHome(leader, 'Jingle Bells');
  await expect(title(guest, 'Jingle Bells')).toBeVisible();
  await button(guest, 'Sing together').click();
  await button(guest, 'Leave session').click();
  await button(guest, 'Done').click();
  await expect(title(guest, 'Jingle Bells')).toBeVisible();
  await guest.goto(`${songbook.address}songs/stille-nacht`);
  await expect(guest.getByText('or you need an account')).toBeVisible();
});

test('a guest who leaves during a hidden song comes to the home page', async ({
  page: leader,
  newPhone,
  songbook,
}) => {
  await createAccount(leader, songbook.firstLink, 'Ada');
  const { invitation } = await startSession(leader);
  await openFromHome(leader, 'Stille Nacht');
  const guest = await newPhone();
  await guest.goto(invitation);
  await expect(title(guest, 'Stille Nacht')).toBeVisible();
  await button(guest, 'Sing together').click();
  await button(guest, 'Leave session').click();
  await expect(guest).toHaveURL(songbook.address);
  await expect(guest.getByRole('searchbox')).toBeVisible();
});

test('a guest without reception keeps the song, and can sign in later', async ({
  page: leader,
  newPhone,
  songbook,
}) => {
  await createAccount(leader, songbook.firstLink, 'Ada');
  const { invitation } = await startSession(leader);
  await openFromHome(leader, 'Stille Nacht');
  const guest = await newPhone();
  await guest.goto(invitation);
  await expect(title(guest, 'Stille Nacht')).toBeVisible();
  await guest.getByRole('button', { name: 'Menu', exact: true }).click();
  await guest.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click();
  await fillSignIn(guest, 'Ada');
  await expect
    .poll(() => songsInMenu(guest))
    .toEqual(['Jingle Bells', 'O Tannenbaum', 'Stille Nacht, Heilige Nacht']);
  await expect(guest.getByText('Following', { exact: true })).toBeVisible();
  await expect(title(guest, 'Stille Nacht')).toBeVisible();

  const other = await newPhone();
  await other.goto(invitation);
  await expect(title(other, 'Stille Nacht')).toBeVisible();
  await songbook.stop();
  await expect(
    other.getByRole('region', { name: 'Player' }).getByText('No connection to the session'),
  ).toBeVisible();
  await expect(title(other, 'Stille Nacht')).toBeVisible();
});

test('a guest who leads can go on with the hidden song, but not open others', async ({
  page: leader,
  newPhone,
  songbook,
}) => {
  await createAccount(leader, songbook.firstLink, 'Ada');
  const { lead } = await startSession(leader);
  await openFromHome(leader, 'Stille Nacht');
  const guest = await newPhone();
  // An outdated copy of the songs is the only way to another hidden song.
  await guest.route('**/songs.json', async (route) => {
    const songs = await (await route.fetch()).json();
    const abc = songs[0].abc.replace('T:Jingle Bells', 'T:Outdated');
    await route.fulfill({ json: [...songs, { id: 'o-tannenbaum', abc }] });
  });
  await guest.goto(lead);
  await expect(title(guest, 'Stille Nacht')).toBeVisible();
  await button(guest, 'Next verse').click();
  await expect(leader.getByText('Verse 2 of 3')).toBeVisible();
  await goHome(guest);
  await openFromHome(guest, 'Outdated');
  await expect(guest.getByText('The others cannot see this song')).toBeVisible();
  await expect(title(leader, 'Stille Nacht')).toBeVisible();
});
