import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSongbookServer } from '../src/server.mjs';

export const PASSWORD = 'correct horse';
export const SONGS = {
  open: 'X:1\nT:Open\n% visibility: PUBLIC\n',
  secret: 'X:1\nT:Secret\n% visibility: PRIVATE\n',
  forgotten: 'X:1\nT:Forgotten\n',
};

async function freePort() {
  const server = createServer();
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  await new Promise((done) => server.close(done));
  return port;
}

let devices = 0;

/** Behaves like a browser behind a proxy: it keeps cookies, names its page and has an address of its own. */
export class Device {
  cookies = new Map();
  ownAddress = `192.0.2.${++devices}`;

  constructor(address) {
    this.address = address;
  }

  get cookie() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  }

  async fetch(path, { body, headers, ...options } = {}) {
    const response = await fetch(new URL(path, this.address), {
      ...(body !== undefined && { method: 'POST', body: JSON.stringify(body) }),
      ...options,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        origin: new URL(this.address).origin,
        'x-forwarded-for': this.ownAddress,
        ...(this.cookies.size && { cookie: this.cookie }),
        ...headers,
      },
    });
    for (const line of response.headers.getSetCookie()) {
      const [, name, value, attributes] = /^([^=]+)=([^;]*)(.*)$/.exec(line);
      if (/max-age=0/i.test(attributes)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return response;
  }

  /** Returns the status, or the code of a refusal. */
  async post(path, body = {}) {
    const response = await this.fetch(path, { body });
    return { status: response.status, ...(await response.json()) };
  }

  use(link, name, password = PASSWORD) {
    return this.post('/api/link/use', { secret: new URL(link).hash.slice(1), name, password });
  }

  signIn(name, password = PASSWORD) {
    return this.post('/api/sign-in', { name, password });
  }

  async person() {
    return (await (await this.fetch('/api/me')).json()).person;
  }

  async accounts() {
    return (await (await this.fetch('/api/accounts')).json()).accounts;
  }

  async songs() {
    return (await (await this.fetch('/songs.json')).json()).map(({ id }) => id).sort();
  }
}

export async function startSongbook(options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'liederfunke-'));
  for (const folder of ['app', 'songs']) await mkdir(join(root, folder));
  await writeFile(join(root, 'app/index.html'), '<title>app</title>');
  for (const [id, abc] of Object.entries(SONGS))
    await writeFile(join(root, `songs/${id}.abc`), abc);
  const port = await freePort();
  const address = `http://127.0.0.1:${port}/`;
  const start = async (changedOptions) => {
    const songbook = await createSongbookServer({
      appFolder: join(root, 'app'),
      songFolder: join(root, 'songs'),
      dataFolder: join(root, 'data'),
      publicUrl: address,
      trustedProxies: ['127.0.0.1'],
      ...options,
      ...changedOptions,
    });
    await new Promise((done) => songbook.server.listen(port, '127.0.0.1', done));
    return songbook;
  };
  let running = await start();
  const stop = async () => {
    running.server.closeAllConnections();
    await running.stop();
  };

  return {
    root,
    port,
    address,
    get accounts() {
      return running.accounts;
    },
    device: () => new Device(address),
    async administrator(name = 'Ada') {
      const device = new Device(address);
      await device.use(running.accounts.links.forFirstAccount(), name);
      return device;
    },
    async member(administrator, name) {
      const device = new Device(address);
      await device.use((await administrator.post('/api/invitations')).link, name);
      return device;
    },
    async restart(changedOptions) {
      await stop();
      running = await start(changedOptions);
    },
    async stop() {
      await stop();
      await rm(root, { recursive: true });
    },
  };
}
