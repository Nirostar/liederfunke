import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { newerReleaseThan } from './newer-release.mjs';
import { addSessions, readPublicUrl } from './sessions.mjs';
import { readSongs } from './songs.mjs';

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

async function send(request, response, body, type, cacheControl) {
  const etag = `"${createHash('sha256').update(body).digest('base64url')}"`;
  const headers = {
    'Cache-Control': cacheControl,
    'Content-Type': type,
    ETag: etag,
    Vary: 'Accept-Encoding',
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

export async function createSongbookServer({
  appFolder,
  songFolder,
  findNewerRelease = async () => null,
}) {
  const app = await loadApp(appFolder);

  async function respond(request, response) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/songs.json') {
      const songs = JSON.stringify(await readSongs(songFolder));
      await send(request, response, songs, CONTENT_TYPES['.json'], 'no-cache');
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

  return createServer((request, response) => {
    respond(request, response).catch((error) => {
      console.error(`${request.method} ${request.url} failed:`, error);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  const songFolder = resolve(process.env.SONGS_DIR ?? 'songs');
  const appFolder = resolve(process.env.APP_DIR ?? 'web/dist/liederfunke/browser');
  const publicUrl = readPublicUrl(process.env.PUBLIC_URL);
  const { version } = JSON.parse(await readFile(new URL('../../package.json', import.meta.url)));
  const findNewerRelease =
    process.env.UPDATE_CHECK === 'off' ? undefined : newerReleaseThan(version);
  const server = await createSongbookServer({ appFolder, songFolder, findNewerRelease });
  const sessions = addSessions(server, { publicUrl });
  server.listen(port, () =>
    console.log(`Liederfunke listens on port ${port} and reads songs from ${songFolder}`),
  );
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => {
      sessions.close();
      server.close(() => process.exit(0));
    });
}
