import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createSongbookServer } from '../src/server.mjs';
import { isPublic, readSongs, songId } from '../src/songs.mjs';

let root, songbook, server, base;

before(async () => {
  root = await mkdtemp(join(tmpdir(), 'liederfunke-'));
  await mkdir(join(root, 'app'));
  await mkdir(join(root, 'songs/camp'), { recursive: true });
  await mkdir(join(root, 'songs/.git'));
  await writeFile(join(root, 'app/index.html'), '<title>app</title>');
  await writeFile(join(root, 'app/main-ABCDEF12.js'), 'run()');
  await writeFile(join(root, 'songs/First Song.abc'), 'X:1\r\nT:First\r\n% visibility: PUBLIC\r\n');
  await writeFile(join(root, 'songs/camp/Süßes Lied.abc'), 'X:1\nT:Second\n% visibility: PUBLIC\n');
  await writeFile(join(root, 'songs/notes.txt'), 'private');
  await writeFile(join(root, 'songs/.git/hidden.abc'), 'X:1\n');
  songbook = await createSongbookServer({
    appFolder: join(root, 'app'),
    songFolder: join(root, 'songs'),
    dataFolder: join(root, 'data'),
    publicUrl: 'http://localhost/',
    findNewerRelease: async () => '9.0.0',
  });
  server = songbook.server;
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await songbook.stop();
  await rm(root, { recursive: true });
});

function statusOfRawPath(path) {
  return new Promise((done, fail) => {
    request({ port: server.address().port, host: '127.0.0.1', path }, (response) => {
      response.resume();
      done(response.statusCode);
    })
      .on('error', fail)
      .end();
  });
}

test('creates readable addresses', () => {
  assert.equal(songId('camp/Süßes Lied.abc'), 'camp-suesses-lied');
  assert.equal(songId('Café (alt).ABC'), 'cafe-alt');
});

test('offers only abc files, with normalised line ends', async () => {
  const songs = await (await fetch(`${base}/songs.json`)).json();
  assert.deepEqual(songs, [
    { id: 'first-song', abc: 'X:1\nT:First\n% visibility: PUBLIC\n' },
    { id: 'camp-suesses-lied', abc: 'X:1\nT:Second\n% visibility: PUBLIC\n' },
  ]);
});

test('takes a song for public only if it says so without contradiction', () => {
  const withLines = (...lines) => isPublic({ abc: ['X:1', ...lines, 'K:C'].join('\n') });
  assert.equal(withLines('% visibility: PUBLIC'), true);
  assert.equal(withLines(), false);
  assert.equal(withLines('% visibility: PRIVATE'), false);
  assert.equal(withLines('% visibility: public'), false);
  assert.equal(withLines('% visibility: PUBLIC', '% visibility: PRIVATE'), false);
});

test('skips a second file with the same address', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'liederfunke-duplicates-'));
  await writeFile(join(folder, 'a b.abc'), 'one');
  await writeFile(join(folder, 'a-b.abc'), 'two');
  assert.deepEqual(await readSongs(folder), [{ id: 'a-b', abc: 'one' }]);
  await rm(folder, { recursive: true });
});

test('shows added songs without a restart and answers unchanged songs with 304', async () => {
  const etag = (await fetch(`${base}/songs.json`)).headers.get('etag');
  const headers = { 'If-None-Match': etag };
  assert.equal((await fetch(`${base}/songs.json`, { headers })).status, 304);
  await writeFile(join(root, 'songs/third.abc'), 'X:1\nT:Third\n% visibility: PUBLIC\n');
  const changed = await fetch(`${base}/songs.json`, { headers });
  assert.equal(changed.status, 200);
  assert.equal((await changed.json()).length, 3);
});

test('serves the app for page addresses and caches hashed files', async () => {
  assert.match(await (await fetch(`${base}/songs/first-song`)).text(), /<title>app/);
  assert.match((await fetch(`${base}/main-ABCDEF12.js`)).headers.get('cache-control'), /immutable/);
});

test('names a newer release, or none when the search is off', async () => {
  const releaseOf = async (address) => (await fetch(`${address}/newer-release.json`)).json();
  assert.deepEqual(await releaseOf(base), { version: '9.0.0' });
  const quiet = await createSongbookServer({
    appFolder: join(root, 'app'),
    songFolder: root,
    dataFolder: join(root, 'quiet-data'),
    publicUrl: 'http://localhost/',
  });
  await new Promise((done) => quiet.server.listen(0, '127.0.0.1', done));
  const address = `http://127.0.0.1:${quiet.server.address().port}`;
  assert.deepEqual(await releaseOf(address), { version: null });
  quiet.server.closeAllConnections();
  await quiet.stop();
});

test('does not reveal other files', async () => {
  for (const path of [
    '/notes.txt',
    '/songs/notes.txt',
    '/../songs/notes.txt',
    '/..%2fsongs%2fnotes.txt',
    '/%2e%2e/songs/notes.txt',
  ]) {
    assert.equal(await statusOfRawPath(path), 404, path);
  }
  assert.equal((await fetch(`${base}/songs.json`, { method: 'POST' })).status, 405);
});
