import { expect, Page, test as base } from '@playwright/test';
import { createHash } from 'node:crypto';
import { cp, readFile, writeFile } from 'node:fs/promises';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { createSongbookServer } from '../../server/src/server.mjs';
import { untilStoredOnPhone } from './stored-app';

const REPOSITORY = resolve(import.meta.dirname, '../..');

/** A server of its own, whose app can be replaced by a newer one. */
class UpdatableServer {
  /** What the search for a new version has to wait for. */
  answer: Promise<void> = Promise.resolve();

  private constructor(
    private readonly folder: string,
    private readonly server: Server,
  ) {}

  static async start(folder: string, dataFolder: string): Promise<UpdatableServer> {
    await cp(join(REPOSITORY, 'web/dist/liederfunke/browser'), folder, { recursive: true });
    const songbook = await createSongbookServer({
      appFolder: folder,
      songFolder: join(REPOSITORY, 'songs'),
      dataFolder,
      publicUrl: 'https://songs.example.org/',
      address: undefined,
      trustedProxies: [],
    });
    const server: Server = songbook.server;
    const updatable = new UpdatableServer(folder, server);
    const [respond] = server.listeners('request');
    server.removeAllListeners('request');
    server.on('request', async (request: IncomingMessage, response: ServerResponse) => {
      if (request.url?.startsWith('/ngsw.json')) await updatable.answer;
      respond.call(server, request, response);
    });
    await new Promise<void>((done) => server.listen(0, done));
    return updatable;
  }

  get address(): string {
    return `http://localhost:${(this.server.address() as AddressInfo).port}`;
  }

  async installNewVersion(): Promise<void> {
    const [page, manifest] = ['index.html', 'ngsw.json'].map((name) => join(this.folder, name));
    const html = (await readFile(page, 'utf8')).replace('<head>', '<head><meta name="new-app">');
    await writeFile(page, html);
    const content = JSON.parse(await readFile(manifest, 'utf8'));
    content.hashTable['/index.html'] = createHash('sha1').update(html).digest('hex');
    await writeFile(manifest, JSON.stringify(content));
  }

  stop(): void {
    this.server.close();
    this.server.closeAllConnections();
  }
}

const test = base.extend<{ server: UpdatableServer }>({
  server: async ({ page }, use, testInfo) => {
    const server = await UpdatableServer.start(
      testInfo.outputPath('app'),
      testInfo.outputPath('data'),
    );
    await page.goto(server.address);
    await untilStoredOnPhone(page);
    await use(server);
    server.stop();
  },
});
test.use({ serviceWorkers: 'allow' });

const newApp = (page: Page) => page.locator('meta[name="new-app"]');
const offer = (page: Page) => page.getByRole('button', { name: 'Update the app' });
const title = (page: Page) => page.getByRole('heading', { name: 'Jingle Bells' });

test('changes to a new version when the app is opened', async ({ page, server }) => {
  await server.installNewVersion();
  await page.goto(`${server.address}/songs/jingle-bells`);
  await expect(newApp(page)).toBeAttached({ timeout: 9000 });
  await expect(title(page)).toBeVisible();
  await expect(page).toHaveURL(`${server.address}/songs/jingle-bells`);
  await expect(offer(page)).toBeHidden();
});

test('only offers a new version to somebody who is busy', async ({ page, server }) => {
  let letAnswer = () => {};
  server.answer = new Promise((done) => (letAnswer = done));
  await server.installNewVersion();
  await page.goto(server.address);
  await page.getByRole('searchbox').fill('jingle');
  await page.getByRole('searchbox').press('End');
  letAnswer();
  await expect(offer(page)).toBeVisible({ timeout: 9000 });
  await expect(newApp(page)).not.toBeAttached();
  await expect(page.getByRole('searchbox')).toHaveValue('jingle');
  await page.getByRole('button', { name: 'Menu' }).click();
  const offerInMenu = page.getByRole('dialog').getByRole('button', { name: 'Update the app' });
  expect((await offerInMenu.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await offerInMenu.click();
  await expect(newApp(page)).toBeAttached();
});

test('does not interrupt a session', async ({ page, server }) => {
  await page.getByRole('button', { name: /^Sing together/ }).click();
  await page.getByRole('button', { name: 'Start a session' }).click();
  await expect(page).toHaveURL(/session=/);
  await server.installNewVersion();
  await page.reload();
  await expect(offer(page)).toBeVisible({ timeout: 9000 });
  await expect(newApp(page)).not.toBeAttached();
  await expect(page).toHaveURL(/session=/);
});

test('opens the stored version when the server does not answer', async ({ page, server }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  server.answer = new Promise(() => {});
  await server.installNewVersion();
  await page.goto(`${server.address}/songs/jingle-bells`);
  await expect(title(page)).toBeVisible({ timeout: 3000 });
  server.stop();
  await page.reload();
  await expect(title(page)).toBeVisible({ timeout: 6000 });
  await expect(newApp(page)).not.toBeAttached();
  await expect(offer(page)).toBeHidden();
  expect(errors).toEqual([]);
});
