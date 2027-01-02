import { expect, type Page, test as base } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { readDevUsers } from '../../server/src/dev-users.mjs';
import { createSongbookServer } from '../../server/src/server.mjs';
import { openPhoneMenu } from './menu';

const REPOSITORY = resolve(import.meta.dirname, '../..');
const HIDDEN = ['stille-nacht', 'o-tannenbaum'];
export const PASSWORD = 'correct horse';

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, done));
  const { port } = server.address() as AddressInfo;
  await new Promise((done) => server.close(done));
  return port;
}

/** A server of its own with accounts, on which only "Jingle Bells" is public. */
export class Songbook {
  private constructor(
    readonly address: string,
    private readonly songFolder: string,
    private readonly running: Awaited<ReturnType<typeof createSongbookServer>>,
  ) {}

  static async start(folder: string, devUsers: string): Promise<Songbook> {
    const songFolder = join(folder, 'songs');
    await mkdir(songFolder, { recursive: true });
    for (const id of ['jingle-bells', ...HIDDEN]) {
      const abc = await readFile(join(REPOSITORY, `songs/${id}.abc`), 'utf8');
      const visibility = HIDDEN.includes(id) ? 'PRIVATE' : 'PUBLIC';
      await writeFile(
        join(songFolder, `${id}.abc`),
        abc.replace('% visibility: PUBLIC', `% visibility: ${visibility}`),
      );
    }
    const port = await freePort();
    const address = `http://localhost:${port}/`;
    const running = await createSongbookServer({
      appFolder: join(REPOSITORY, 'web/dist/liederfunke/browser'),
      songFolder,
      dataFolder: join(folder, 'data'),
      publicUrl: address,
      address,
      trustedProxies: [],
      devUsers: readDevUsers(devUsers),
    });
    await new Promise<void>((done) => (running.server as Server).listen(port, done));
    return new Songbook(address, songFolder, running);
  }

  /** The link that an operator finds in the log. */
  get firstLink(): string {
    return this.running.accounts.links.forFirstAccount();
  }

  async addSong(id: string, abc: string): Promise<void> {
    await writeFile(join(this.songFolder, `${id}.abc`), abc);
  }

  /** Makes the connection fail, as without reception. */
  async stop(): Promise<void> {
    if (!this.running.server.listening) return;
    this.running.server.closeAllConnections();
    await this.running.stop();
  }
}

export const test = base.extend<{
  /** As in the setting `DEV_USERS`. */
  devUsers: string;
  songbook: Songbook;
  newPhone: () => Promise<Page>;
}>({
  devUsers: ['', { option: true }],
  songbook: async ({ devUsers }, use, testInfo) => {
    const songbook = await Songbook.start(testInfo.outputPath('songbook'), devUsers);
    await use(songbook);
    await songbook.stop();
  },
  newPhone: async ({ browser, contextOptions }, use) => {
    const pages: Page[] = [];
    await use(async () => {
      const page = await (await browser.newContext(contextOptions)).newPage();
      pages.push(page);
      return page;
    });
    await Promise.all(pages.map((page) => page.context().close()));
  },
});

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Creates an account with a link and ends on the home page. */
export async function createAccount(page: Page, link: string, name: string) {
  await page.goto(link);
  await page.getByLabel('User name').fill(name);
  await page.getByLabel('New password').fill(PASSWORD);
  await button(page, 'Create account').click();
  await expect(page.getByRole('heading', { name: 'Liederfunke' })).toBeVisible();
}

export async function fillSignIn(page: Page, name: string, password = PASSWORD) {
  const sheet = page.getByRole('dialog', { name: 'Sign in' });
  await sheet.getByLabel('User name').fill(name);
  await sheet.getByLabel('Password', { exact: true }).fill(password);
  await sheet.getByRole('button', { name: 'Sign in' }).click();
}

export async function openPeople(page: Page) {
  const menu = await openPhoneMenu(page);
  await menu.getByRole('link', { name: 'People' }).click();
  await expect(page.getByRole('heading', { name: 'People' })).toBeVisible();
}

/** Shows a link for somebody and returns it. */
export async function readLink(page: Page, action: string): Promise<string> {
  await button(page, action).click();
  const link = await page.getByRole('textbox', { name: 'Link' }).inputValue();
  await button(page, 'Done').click();
  return link;
}

/** The titles that the menu offers. */
export async function songsInMenu(page: Page, search = ' '): Promise<string[]> {
  const menu = await openPhoneMenu(page);
  await menu.getByRole('searchbox').fill(search);
  // Only the folders, which a search replaces, use details.
  await expect(menu.locator('app-song-tree details')).toHaveCount(0);
  const titles = await menu.locator('app-song-tree li a').allInnerTexts();
  await menu.getByRole('searchbox').fill('');
  await menu.getByRole('button', { name: 'Close menu' }).click();
  await expect(menu).toHaveCount(0);
  return titles.map((title) => title.trim()).sort();
}
