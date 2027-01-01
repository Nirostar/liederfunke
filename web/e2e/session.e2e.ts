import { Browser, BrowserContext, expect, Page } from '@playwright/test';
import jsQR from 'jsqr';
import { openFromHome } from './example-songs';
import { useSongPrelude } from './song-prelude';
import { goHome, openPhoneMenu, openSettings } from './menu';
import { test as base } from './songbook';

/** Opens a separate phone, which shares nothing with the others. */
const test = base.extend({
  newPhone: async ({ browser, contextOptions }, use) => {
    const contexts: BrowserContext[] = [];
    await use(() => openPhone(browser, contextOptions, contexts));
    await Promise.all(contexts.map((context) => context.close()));
  },
});

async function openPhone(browser: Browser, options: object, contexts: BrowserContext[]) {
  const context = await browser.newContext(options);
  contexts.push(context);
  const page = await context.newPage();
  await useSongPrelude(page, 'NONE');
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...parameters) {
      document.documentElement.dataset['heard'] = 'yes';
      return start.apply(this, parameters);
    };
  });
  return page;
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const sounding = (page: Page) => page.locator('.sounding');
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const position = (page: Page) => page.getByRole('slider', { name: 'Position in the verse' });
const playerRegion = (page: Page) => page.getByRole('region', { name: 'Player' });
const lostLead = (page: Page) => page.getByText('Somebody else leads the session now');
const heard = (page: Page) => page.evaluate(() => document.documentElement.dataset['heard']);
const isLeaderAddress = /leader=true/;

const localPart = (link: string) => new URL(link).pathname + new URL(link).search;

async function startSession(page: Page, path = '/') {
  await page.goto(path);
  await page.getByRole('button', { name: /^Sing together/ }).click();
  await button(page, 'Start a session').click();
  const invitation = page.getByRole('textbox', { name: 'Invitation' });
  await expect(invitation).toBeVisible();
  await expect(page.getByText('Phones connected: 1')).toBeVisible();
  const links = {
    invitation: localPart(await invitation.inputValue()),
    lead: localPart(await page.getByLabel('Link for the lead').inputValue()),
  };
  await button(page, 'Done').click();
  return links;
}

async function choose(page: Page, song: string) {
  await openFromHome(page, song);
  await expect(title(page, song)).toBeVisible();
}

async function play(page: Page) {
  await button(page, 'Play').click();
  await expect(sounding(page)).toHaveCount(1, { timeout: 15_000 });
}

/** Lets a test interrupt the connection of a phone to its session. */
async function interruptible(page: Page) {
  let isInterrupted = false;
  let cut = () => undefined as void;
  await page.routeWebSocket('**/session', (phone) => {
    if (isInterrupted) {
      void phone.close();
      return;
    }
    const server = phone.connectToServer();
    cut = () => {
      void phone.close();
      void server.close();
    };
  });
  return {
    interrupt: () => {
      isInterrupted = true;
      cut();
    },
    restore: () => {
      isInterrupted = false;
    },
  };
}

test('invites with a QR code and does not reveal the lead', async ({ newPhone }) => {
  const leader = await newPhone();
  const { invitation, lead } = await startSession(leader);
  await expect(leader).toHaveURL(isLeaderAddress);
  expect(invitation).toMatch(/^\/\?session=[0-9a-f-]{36}$/);
  expect(lead).toBe(`${invitation}&leader=true`);

  await leader.getByRole('button', { name: /^Sing together/ }).click();
  const image = await leader.getByRole('img', { name: 'QR code of the invitation' }).screenshot();
  const pixels = await leader.evaluate(
    async (png) => {
      const bitmap = await createImageBitmap(await (await fetch(png)).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      return { data: Array.from(data), width, height };
    },
    `data:image/png;base64,${image.toString('base64')}`,
  );
  const code = jsQR(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height);
  expect(code?.data).toBe(`https://songs.example.org${invitation}`);
});

test('copies the invitation', async ({ newPhone }) => {
  const leader = await newPhone();
  const { invitation } = await startSession(leader);
  await leader.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await leader.getByRole('button', { name: /^Sing together/ }).click();
  await button(leader, 'Copy link').first().click();
  await expect(leader.getByText('Copied')).toBeVisible();
  expect(await leader.evaluate(() => navigator.clipboard.readText())).toBe(
    `https://songs.example.org${invitation}`,
  );
});

test('says when other phones cannot open the address', async ({ newPhone }) => {
  const leader = await newPhone();
  await leader.routeWebSocket('**/session', (phone) => {
    const server = phone.connectToServer();
    server.onMessage((text) => {
      const { publicUrl: _, ...message } = JSON.parse(text.toString());
      phone.send(JSON.stringify(message));
    });
  });
  await startSession(leader);
  await leader.getByRole('button', { name: /^Sing together/ }).click();
  await expect(leader.getByText('Other phones cannot open this address')).toBeVisible();
  await expect(leader.getByRole('img', { name: 'QR code of the invitation' })).toHaveCount(0);
});

test('says when a session is not possible', async ({ newPhone }) => {
  const phone = await newPhone();
  const connection = await interruptible(phone);
  connection.interrupt();
  await phone.goto('/songs/jingle-bells');
  await button(phone, 'Sing together').click();
  await button(phone, 'Start a session').click();
  await expect(phone.getByText('A session is not possible right now')).toBeVisible();
  await expect(phone).not.toHaveURL(/session=/);
  await button(phone, 'Done').click();
  await play(phone);
});

test('followers see song, place and key of the leader without sound', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const { invitation } = await startSession(leader);
  await follower.goto(invitation);
  await expect(follower.getByText('Waiting for the leader')).toBeVisible();

  await choose(leader, 'Jingle Bells');
  await expect(title(follower, 'Jingle Bells')).toBeVisible();
  await expect(follower).toHaveURL(/\/songs\/jingle-bells\?session=/);
  await expect(follower.getByText('Following', { exact: true })).toBeVisible();
  for (const name of ['Play', 'Next verse', 'Previous verse'])
    await expect(button(follower, name)).toHaveCount(0);
  await expect(position(follower)).toHaveCount(0);
  await expect(button(follower, 'Larger')).toBeVisible();
  await expect(button(follower, 'Key and tempo')).toHaveCount(0);

  await play(leader);
  await expect(sounding(follower)).toHaveCount(1);
  expect(await heard(leader)).toBe('yes');
  expect(await heard(follower)).toBeUndefined();

  await leader.waitForTimeout(1000);
  await button(leader, 'Pause').click();
  const paused = await sounding(leader).evaluate((note) => note.getAttribute('class'));
  await follower.waitForTimeout(700);
  expect(await sounding(follower).evaluate((note) => note.getAttribute('class'))).toBe(paused);

  await follower.getByText('Lyrics', { exact: true }).click();
  await expect(follower.locator('.chord').first()).toHaveText('D');
  await button(leader, 'Key and tempo').click();
  await button(leader, 'Raise the key').click();
  await expect(follower.locator('.chord').first()).toHaveText('E♭');
  await button(leader, 'Done').click();

  await goHome(leader);
  await expect(leader).toHaveURL(/\/\?session=.*leader=true/);
  await expect(title(follower, 'Jingle Bells')).toBeVisible();
  await choose(leader, 'Stille Nacht');
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  await expect(follower.locator('.chord').first()).toHaveText('A');
  expect(await heard(follower)).toBeUndefined();
});

test('shows verse and prelude of the leader, also to people who join late', async ({
  newPhone,
}) => {
  const [leader, late] = [await newPhone(), await newPhone()];
  for (const phone of [leader, late]) {
    await phone.unrouteAll();
    await useSongPrelude(phone, 'LAST_LINE');
  }
  const { invitation } = await startSession(leader, '/songs/ihr-kinderlein-kommet');
  await button(leader, 'Play').click();
  await expect(leader.getByText('Prelude', { exact: true })).toBeVisible({ timeout: 15_000 });
  await late.goto(invitation);
  await expect(late.getByText('Prelude', { exact: true })).toBeVisible();
  await expect(late.getByText('Verse 1 of 3')).toBeVisible({ timeout: 10_000 });
  await button(leader, 'Next verse').click();
  await expect(late.getByText('Verse 2 of 3')).toBeVisible();
  await position(leader).fill('98');
  await expect(late.getByText('Verse 3 of 3')).toBeVisible();
  await position(leader).fill('98');
  await expect(late.getByText('Verse 1 of 3')).toBeVisible();
  await expect(sounding(late)).toHaveCount(0);
});

test('followers return to the refrain with the leader', async ({ newPhone, songbook }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const abc =
    'X:1\nT:Again\nC:traditional\n% visibility: PUBLIC\n% prelude: NONE\nM:4/4\nL:1/4\nQ:1/4=60\nK:C\n' +
    'C4 | !fine!D4 |\nw:sing now\nE4 | !D.C.alfine!F4 |]\nw:one two\n';
  await songbook.addSong('again', abc);
  for (const phone of [leader, follower]) await phone.unrouteAll();
  const { invitation } = await startSession(leader, `${songbook.address}songs/again`);
  await follower.goto(new URL(invitation, songbook.address).href);
  await play(leader);
  await position(leader).fill('97');
  await expect(leader.getByText('Refrain', { exact: true })).toBeVisible();
  await expect(follower.getByText('Refrain', { exact: true })).toBeVisible();
  await expect(sounding(follower).first()).toBeVisible();
  await button(leader, 'Pause').click();
  await expect(follower.getByText('Refrain', { exact: true })).toBeVisible();
});

test('stays in step although messages are late', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  await follower.routeWebSocket('**/session', (phone) => {
    const server = phone.connectToServer();
    let timeAnswers = 0;
    let delivered = Promise.resolve();
    server.onMessage((text) => {
      const isTime = text.toString().includes('"time"');
      // One quick answer is enough to know the time of the server.
      const delay = isTime && timeAnswers++ % 4 === 0 ? 0 : 400;
      const arrival = new Promise<void>((done) => setTimeout(done, delay));
      delivered = delivered.then(() => arrival).then(() => phone.send(text));
    });
  });
  for (const phone of [leader, follower])
    await phone.addInitScript(() => {
      const notes: Record<string, number> = {};
      Object.assign(window, { notes });
      new MutationObserver(() => {
        const note = document.querySelector('.sounding')?.getAttribute('class');
        if (note) notes[note] ??= performance.timeOrigin + performance.now();
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
  const { invitation } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  await play(leader);
  await leader.waitForTimeout(8000);

  const read = (page: Page) =>
    page.evaluate(() => (window as unknown as { notes: Record<string, number> }).notes);
  const [played, shown] = [await read(leader), await read(follower)];
  const delays = Object.keys(shown)
    .filter((note) => note in played)
    .map((note) => Math.abs(shown[note] - played[note]))
    .sort((a, b) => a - b);
  expect(delays.length).toBeGreaterThan(4);
  expect(delays[Math.floor(delays.length / 2)]).toBeLessThan(100);
});

test('hands over the lead with a pause and tells the previous leader', async ({ newPhone }) => {
  const [first, second, follower] = [await newPhone(), await newPhone(), await newPhone()];
  const { invitation, lead } = await startSession(first, '/songs/stille-nacht');
  await follower.goto(invitation);
  await play(first);
  await position(first).fill('50');

  await second.goto(lead);
  await expect(title(second, 'Stille Nacht')).toBeVisible();
  await expect(lostLead(first)).toBeVisible();
  await expect(first).not.toHaveURL(isLeaderAddress);
  await expect(first).toHaveURL(/session=/);
  await expect(button(first, 'Play')).toHaveCount(0);
  await expect(button(first, 'Pause')).toHaveCount(0);
  await expect(second).toHaveURL(isLeaderAddress);
  await expect(button(second, 'Play')).toBeVisible();
  await expect.poll(async () => Number(await position(second).inputValue())).toBeGreaterThan(50);
  expect(Number(await position(second).inputValue())).toBeLessThan(70);

  await play(second);
  await expect(sounding(first)).toHaveCount(1);
  await expect(sounding(follower)).toHaveCount(1);
  await expect(lostLead(first)).toBeHidden({ timeout: 8000 });

  await first.reload();
  await expect(first.getByText('Following', { exact: true })).toBeVisible();
  await expect(button(second, 'Pause')).toBeVisible();
});

test('a leader who was away during a takeover follows afterwards', async ({ newPhone }) => {
  const [first, second] = [await newPhone(), await newPhone()];
  const connection = await interruptible(first);
  const { lead } = await startSession(first, '/songs/stille-nacht');
  await play(first);
  connection.interrupt();
  await expect(playerRegion(first).getByText('No connection to the session')).toBeVisible();
  await expect(button(first, 'Pause')).toBeVisible();
  await second.goto(lead);
  await expect(second.getByRole('button', { name: 'Play' })).toBeVisible();
  await expect(first).toHaveURL(isLeaderAddress);

  connection.restore();
  await first.reload();
  await expect(lostLead(first)).toBeVisible();
  await expect(first).not.toHaveURL(isLeaderAddress);
  await expect(button(second, 'Play')).toBeVisible();
});

test('a leader returns as leader after a reload and an interruption', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const connection = await interruptible(leader);
  const { invitation } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await expect(title(follower, 'Stille Nacht')).toBeVisible();

  connection.interrupt();
  await expect(follower.getByText('The leader is not connected')).toBeVisible();
  await button(leader, 'Next verse').click();
  connection.restore();
  await expect(follower.getByText('Verse 2 of 3')).toBeVisible({ timeout: 15_000 });

  await leader.reload();
  await expect(leader).toHaveURL(isLeaderAddress);
  await expect(leader.getByText('Verse 2 of 3')).toBeVisible();
  await expect(lostLead(leader)).toBeHidden();
});

test('a follower without reception catches up', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const connection = await interruptible(follower);
  const { invitation } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  connection.interrupt();
  await expect(playerRegion(follower).getByText('No connection to the session')).toBeVisible();
  await expect(follower.locator('app-notation svg').first()).toBeVisible();
  await goHome(leader);
  await choose(leader, 'O Tannenbaum');
  connection.restore();
  await expect(title(follower, 'O Tannenbaum')).toBeVisible({ timeout: 15_000 });
});

test('warns followers before they leave and lets them return', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const { invitation } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  const warning = follower.getByRole('alertdialog', { name: 'Leave the session?' });

  await goHome(follower);
  await expect(button(follower, 'Stay')).toBeFocused();
  await button(follower, 'Stay').click();
  await expect(warning).toBeHidden();

  for (let attempt = 0; attempt < 2; attempt++) {
    await follower.evaluate(() => history.back());
    await expect(warning).toBeVisible();
    await button(follower, 'Stay').click();
    await expect(warning).toBeHidden();
    await expect(follower).toHaveURL(/\/songs\/stille-nacht\?session=/);
  }

  await follower.evaluate(() => history.back());
  await expect(warning).toBeVisible();
  await follower.keyboard.press('Escape');
  await expect(warning).toBeHidden();
  await expect(follower).toHaveURL(/\/songs\/stille-nacht\?session=/);

  await follower.evaluate(() => history.back());
  await warning.getByRole('button', { name: 'Leave session' }).click();
  await expect(follower).toHaveURL(/\/$/);
  await expect(follower.getByRole('searchbox')).toBeVisible();
  await follower.waitForTimeout(500);
  await expect(follower).toHaveURL(/\/$/);

  await button(follower, 'Return to the last session').click();
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  await expect(follower.getByText('Following', { exact: true })).toBeVisible();
});

test('lets followers choose another song in the menu, which leaves the session', async ({
  newPhone,
}) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const { invitation } = await startSession(leader);
  await follower.goto(invitation);
  await expect(follower.getByText('Waiting for the leader')).toBeVisible();
  const warning = follower.getByRole('alertdialog', { name: 'Leave the session?' });
  const chooseInMenu = async (song: string) => {
    const menu = await openPhoneMenu(follower);
    await menu.getByRole('searchbox').fill(song);
    await menu.getByRole('link', { name: song }).click();
  };

  await chooseInMenu('Jingle Bells');
  await button(follower, 'Stay').click();
  await expect(follower.getByText('Waiting for the leader')).toBeVisible();

  await choose(leader, 'Stille Nacht');
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  await chooseInMenu('Stille Nacht');
  await expect(follower.getByRole('dialog', { name: 'Menu' })).toHaveCount(0);
  await expect(warning).toHaveCount(0);

  await chooseInMenu('Jingle Bells');
  await expect(warning).toBeVisible();
  await expect(title(follower, 'Stille Nacht')).toBeAttached();
  await warning.getByRole('button', { name: 'Leave session' }).click();
  await expect(title(follower, 'Jingle Bells')).toBeVisible();
  await expect(follower).toHaveURL(/\/songs\/jingle-bells$/);
  await expect(button(follower, 'Play')).toBeVisible();
  await expect(title(leader, 'Stille Nacht')).toBeVisible();
});

test('lets followers change their own settings', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const { invitation } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await expect(title(follower, 'Stille Nacht')).toBeVisible();
  await openSettings(follower);
  await follower.getByText('Deutsch').click();
  await expect(follower.locator('html')).toHaveAttribute('lang', 'de');
  await expect(leader.locator('html')).toHaveAttribute('lang', 'en');
  await expect(follower).toHaveURL(/session=/);
});

for (const view of ['Notes', 'Lyrics'])
  test(`keeps the sung line of followers above the bar in ${view.toLowerCase()}`, async ({
    newPhone,
  }) => {
    const [leader, follower] = [await newPhone(), await newPhone()];
    await follower.setViewportSize({ width: 320, height: 400 });
    const { invitation } = await startSession(leader, '/songs/stille-nacht');
    await follower.goto(invitation);
    await follower.getByText(view, { exact: true }).click();
    await play(leader);
    await position(leader).fill('40');
    await follower.waitForTimeout(500);
    await button(leader, 'Pause').click();
    await follower.waitForTimeout(1200);
    const sung = follower.locator(view === 'Notes' ? '.sounding, .sung' : '.sounding');
    const hidden = () =>
      sung.evaluateAll((elements) => {
        const bar = document.querySelector('app-follower-bar section')!.getBoundingClientRect().top;
        return Math.max(...elements.map((element) => element.getBoundingClientRect().bottom)) - bar;
      });
    await follower.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    const behindBar = 15;
    const height = Math.round(400 + (await hidden()) - behindBar);
    await follower.setViewportSize({ width: 320, height });
    expect(Math.abs((await hidden()) - behindBar)).toBeLessThan(2);
    await sung.first().evaluate((element) => element.setAttribute('data-paused', ''));
    await button(leader, 'Play').click();
    await expect(follower.locator('.sounding:not([data-paused])')).toHaveCount(1);
    await follower.waitForTimeout(700);
    expect(await hidden()).toBeLessThanOrEqual(0);
    await button(leader, 'Pause').click();
    await expect(button(leader, 'Play')).toBeVisible();
    await follower.waitForTimeout(1200);
    await follower.evaluate(() => scrollTo({ top: document.body.scrollHeight }));
    const end = follower.locator('app-song-viewer');
    const bar = follower.locator('app-follower-bar section');
    await expect
      .poll(async () => {
        const [{ y, height }, { y: top }] = [
          (await end.boundingBox())!,
          (await bar.boundingBox())!,
        ];
        return y + height - top;
      })
      .toBeLessThanOrEqual(0);
  });

test('gives the controls back to a follower who leaves', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const { invitation } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await play(leader);
  await expect(sounding(follower)).toHaveCount(1);
  await button(follower, 'Sing together').click();
  await button(follower, 'Leave session').click();
  await button(follower, 'Done').click();
  await expect(follower).toHaveURL(/\/songs\/stille-nacht$/);
  await button(follower, 'Play').click();
  await expect.poll(() => heard(follower), { timeout: 15_000 }).toBe('yes');
  await expect(button(leader, 'Pause')).toBeVisible();
});

test('a leader leaves, which pauses the followers, and returns as leader', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  const { invitation, lead } = await startSession(leader, '/songs/stille-nacht');
  await follower.goto(invitation);
  await play(leader);
  await expect(sounding(follower)).toHaveCount(1);
  await button(leader, 'Sing together').click();
  await button(leader, 'Leave session').click();
  await button(leader, 'Done').click();
  await expect(leader).toHaveURL(/\/songs\/stille-nacht$/);
  await expect(follower.getByText('The leader is not connected')).toBeVisible();
  const note = await sounding(follower).evaluate((element) => element.getAttribute('class'));
  await follower.waitForTimeout(1500);
  expect(await sounding(follower).evaluate((element) => element.getAttribute('class'))).toBe(note);

  await goHome(leader);
  await button(leader, 'Return to the last session').click();
  await expect(leader).toHaveURL(isLeaderAddress);
  await expect(follower.getByText('Following', { exact: true })).toBeVisible();

  await goHome(leader);
  await leader.getByRole('button', { name: /^Sing together/ }).click();
  await button(leader, 'Leave session').click();
  await follower.goto(lead);
  await expect(button(follower, 'Play')).toBeVisible();
  await button(leader, 'Done').click();
  await button(leader, 'Return to the last session').click();
  await expect(lostLead(leader)).toBeVisible();
  await expect(leader).not.toHaveURL(isLeaderAddress);
});

test('leads back to the last session from the menu', async ({ newPhone }, testInfo) => {
  const phone = await newPhone();
  await startSession(phone, '/songs/stille-nacht');
  await button(phone, 'Sing together').click();
  await button(phone, 'Leave session').click();
  await button(phone, 'Done').click();
  await goHome(phone);
  await button(phone, 'Menu').click();
  const menu = phone.getByRole('dialog', { name: 'Menu' });
  const rejoin = menu.getByRole('button', { name: 'Return to the last session' });
  await expect(rejoin).toBeInViewport({ ratio: 1 });
  await phone.screenshot({ path: testInfo.outputPath('menu.png'), animations: 'disabled' });
  await rejoin.click();
  await expect(phone).toHaveURL(isLeaderAddress);
  await expect(menu).toHaveCount(0);
  await expect(title(phone, 'Stille Nacht')).toBeVisible();
});

test('offers the last session only for 12 hours', async ({ newPhone }) => {
  const phone = await newPhone();
  const seen = (hours: number) => ({
    session: '0b7e3c1e-5f0a-4c7e-9b1d-2f6a8c4e1d3b',
    term: null,
    seen: Date.now() - hours * 3_600_000,
  });
  const store = (hours: number) =>
    phone.evaluate(
      (value) => localStorage.setItem('liederfunke.lastSession', value),
      JSON.stringify(seen(hours)),
    );
  await phone.goto('/');
  await expect(phone.getByRole('searchbox')).toBeVisible();
  await expect(button(phone, 'Return to the last session')).toHaveCount(0);
  await store(11);
  await phone.reload();
  await expect(button(phone, 'Return to the last session')).toBeVisible();
  await store(13);
  await phone.reload();
  await expect(phone.getByRole('searchbox')).toBeVisible();
  await expect(button(phone, 'Return to the last session')).toHaveCount(0);
});

test('takes followers along when the leader goes from song to song', async ({ newPhone }) => {
  const [leader, follower] = [await newPhone(), await newPhone()];
  await leader.setViewportSize({ width: 1280, height: 800 });
  const { invitation } = await startSession(leader, '/songs/jingle-bells');
  await follower.goto(invitation);
  await expect(title(follower, 'Jingle Bells')).toBeVisible();
  await play(leader);
  await expect(sounding(follower)).toHaveCount(1);
  const menu = leader.getByRole('complementary', { name: 'Menu' });
  await menu.getByRole('link', { name: 'O Tannenbaum' }).first().click();
  await expect(title(follower, 'O Tannenbaum')).toBeVisible();
  await expect(button(leader, 'Play')).toBeVisible();
  await expect(sounding(follower)).toHaveCount(0);
  await play(leader);
  await expect(sounding(follower)).toHaveCount(1);
});
