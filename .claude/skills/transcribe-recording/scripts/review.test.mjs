import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createReview } from './review.mjs';

let work, server, origin;

before(async () => {
  work = await mkdtemp(join(tmpdir(), 'review-'));
  await writeFile(join(work, 'song.abc'), 'X:1\nK:C\nC D |\n');
  await writeFile(join(work, 'check.mp3'), '0123456789');
  server = createReview(join(work, 'song.abc'), work);
  await new Promise((resolve) => server.listen(0, 'localhost', resolve));
  origin = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await rm(work, { recursive: true });
});

const save = (marks, from) =>
  fetch(`${origin}/marks`, { method: 'PUT', body: JSON.stringify(marks), headers: { origin: from } });

test('starts without marks and keeps the saved ones', async () => {
  assert.deepEqual(await (await fetch(`${origin}/marks`)).json(), []);
  const marks = [{ kind: 'Pitch', start: 1, end: 2, note: 'higher' }];
  assert.equal((await save(marks, origin)).status, 204);
  assert.deepEqual(await (await fetch(`${origin}/marks`)).json(), marks);
  assert.deepEqual(JSON.parse(await readFile(join(work, 'marks.json'), 'utf8')), marks);
});

test('takes no marks from other websites', async () => {
  assert.equal((await save([], 'https://example.org')).status, 403);
});

test('sends parts of a recording, so that the player can jump', async () => {
  const response = await fetch(`${origin}/check.mp3`, { headers: { range: 'bytes=2-4' } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), 'bytes 2-4/10');
  assert.equal(await response.text(), '234');
});

test('serves only the files of the review', async () => {
  assert.equal((await fetch(`${origin}/review.mjs`)).status, 404);
});
