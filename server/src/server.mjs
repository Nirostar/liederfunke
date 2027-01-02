import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { accountRequests } from './account-requests.mjs';
import { openAccounts, readTrustedProxies } from './accounts.mjs';
import { DataFolderError } from './data-folder.mjs';
import { readDevUsers } from './dev-users.mjs';
import { newerReleaseThan } from './newer-release.mjs';
import { adviceAbout, publicUrlOrDefault, readPublicUrl } from './public-url.mjs';
import { addSessions } from './sessions.mjs';
import { isPublic, readSongs } from './songs.mjs';

const compress = promisify(gzip);
const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

async function loadApp(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
  return new Map(files.map((file) => ['/' + relative(folder, file).split(sep).join('/'), file]));
}

async function send(request, response, body, type, cacheControl, vary = 'Accept-Encoding') {
  const etag = `"${createHash('sha256').update(body).digest('base64url')}"`;
  const headers = {
    'Cache-Control': cacheControl,
    'Content-Type': type,
    ETag: etag,
    Vary: vary,
    'X-Content-Type-Options': 'nosniff',
  };
  if (request.headers['if-none-match'] === etag) {
    response.writeHead(304, headers).end();
    return;
  }
  const isText = /text|json|javascript|svg/.test(type);
  if (isText && /\bgzip\b/.test(request.headers['accept-encoding'] ?? '')) {
    body = await compress(body);
    headers['Content-Encoding'] = 'gzip';
  }
  headers['Content-Length'] = Buffer.byteLength(body);
  response.writeHead(200, headers).end(request.method === 'HEAD' ? undefined : body);
}

/** The whole songbook: app, songs, accounts and sessions. Without `address`, sessions are shared with the address of the leader. */
export async function createSongbookServer({
  appFolder,
  songFolder,
  dataFolder,
  publicUrl,
  address,
  trustedProxies,
  devUsers = [],
  findNewerRelease = async () => null,
}) {
  const app = await loadApp(appFolder);
  const accounts = await openAccounts({ dataFolder, publicUrl, trustedProxies });
  await accounts.setDevUsers(devUsers);
  const respondToAccountRequest = accountRequests(accounts, { publicUrl, trustedProxies });
  const isSignedIn = async (cookie) => (await accounts.personWith(cookie)).person !== null;

  async function sendSongs(request, response) {
    const songs = await readSongs(songFolder);
    const visible = (await isSignedIn(request.headers.cookie)) ? songs : songs.filter(isPublic);
    const vary = 'Accept-Encoding, Cookie';
    const type = CONTENT_TYPES['.json'];
    await send(request, response, JSON.stringify(visible), type, 'private, no-cache', vary);
  }

  async function respond(request, response) {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname.startsWith('/api/')) {
      await respondToAccountRequest(request, response, pathname);
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (pathname === '/songs.json') {
      await sendSongs(request, response);
      return;
    }
    if (pathname === '/newer-release.json') {
      const release = JSON.stringify({ version: await findNewerRelease() });
      await send(request, response, release, CONTENT_TYPES['.json'], 'no-cache');
      return;
    }
    const isPage = !extname(pathname);
    const file = app.get(isPage ? '/index.html' : pathname);
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    const hasHashedName = /-[A-Z0-9]{8}\.(js|css)$/.test(pathname);
    const cacheControl = hasHashedName ? 'public, max-age=31536000, immutable' : 'no-cache';
    await send(
      request,
      response,
      await readFile(file),
      CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
      cacheControl,
    );
  }

  const server = createServer((request, response) => {
    respond(request, response).catch((error) => {
      console.error(`${request.method} ${request.url} failed:`, error);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    });
  });
  const sessions = addSessions(server, {
    publicUrl: address,
    isSignedIn,
    findSong: async (id) => (await readSongs(songFolder)).find((song) => song.id === id),
  });

  return {
    server,
    accounts,
    async stop() {
      sessions.close();
      await new Promise((done) => {
        server.close(done);
        server.closeIdleConnections();
      });
      accounts.close();
    },
  };
}

async function runSongbook() {
  const { env } = process;
  const port = Number(env.PORT ?? 8080);
  const songFolder = resolve(env.SONGS_DIR ?? 'songs');
  const { version } = JSON.parse(await readFile(new URL('../../package.json', import.meta.url)));
  const { server, accounts, stop } = await createSongbookServer({
    appFolder: resolve(env.APP_DIR ?? 'web/dist/liederfunke/browser'),
    songFolder,
    dataFolder: resolve(env.DATA_DIR ?? 'data'),
    publicUrl: publicUrlOrDefault(env.PUBLIC_URL, port),
    address: readPublicUrl(env.PUBLIC_URL),
    trustedProxies: readTrustedProxies(env.TRUSTED_PROXIES),
    devUsers: readDevUsers(env.DEV_USERS),
    findNewerRelease: env.UPDATE_CHECK === 'off' ? undefined : newerReleaseThan(version),
  });
  server.listen(port, () => {
    console.log(`Liederfunke listens on port ${port} and reads songs from ${songFolder}`);
    const advice = adviceAbout(env.PUBLIC_URL, port);
    if (advice) console.warn(advice);
    if (accounts.hasDevUsers())
      console.warn(
        'DEV_USERS is set, so there are accounts with known passwords. Never use it in production.',
      );
    if (!accounts.hasAccounts())
      console.log(
        `There is no account yet. Create the first one: ${accounts.links.forFirstAccount()}`,
      );
  });
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => stop().then(() => process.exit(0)));
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await runSongbook().catch((error) => {
    if (!(error instanceof DataFolderError)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  });
