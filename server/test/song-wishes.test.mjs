import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { startSongbook } from './songbook.mjs';

const idWith = (digit) => String(digit).repeat(32);

let songbook;
let ada;
let ben;
beforeEach(async () => {
  songbook = await startSongbook();
  ada = await songbook.administrator();
  ben = await songbook.member(ada, 'Ben');
});
afterEach(() => songbook.stop());

const wish = (device, digit, text) => device.post('/api/wishes', { id: idWith(digit), text });
const remove = (device, digit) => device.post(`/api/wishes/${idWith(digit)}/remove`);
const wishesOf = async (device) => (await (await device.fetch('/api/wishes')).json()).wishes;
const textsOf = async (device) => (await wishesOf(device)).map(({ text }) => text);

test('shares the wishes with the names of their authors, the newest first', async () => {
  await wish(ada, 1, 'Bella ciao');
  await wish(ben, 2, '  Der Mond \n ist aufgegangen ');
  const expected = [
    { id: idWith(2), text: 'Der Mond ist aufgegangen', addedBy: 'Ben', isRemovable: true },
    { id: idWith(1), text: 'Bella ciao', addedBy: 'Ada', isRemovable: false },
  ];
  assert.deepEqual(await wishesOf(ben), expected);
  await songbook.restart();
  assert.deepEqual(await wishesOf(ben), expected);
});

test('keeps a wish once that a phone sends again', async () => {
  await wish(ben, 1, 'Bella ciao');
  const { status, wishes } = await wish(ben, 1, 'Bella ciao');
  assert.equal(status, 200);
  assert.equal(wishes.length, 1);
});

test('refuses wishes without text, with too much of it or without a proper id', async () => {
  for (const text of ['', '  ', 'x'.repeat(201), 7, undefined])
    assert.equal((await wish(ben, 1, text)).status, 400);
  for (const id of ['short', undefined, [idWith(1)]])
    assert.equal((await ben.post('/api/wishes', { id, text: 'Bella ciao' })).status, 400);
  assert.equal((await wish(ben, 1, 'x'.repeat(200))).status, 200);
});

test('refuses everybody who is not signed in', async () => {
  await wish(ada, 1, 'Bella ciao');
  const stranger = songbook.device();
  assert.equal((await stranger.fetch('/api/wishes')).status, 401);
  assert.equal((await wish(stranger, 2, 'Spam')).status, 401);
  assert.equal((await remove(stranger, 1)).status, 401);
  assert.deepEqual(await textsOf(ada), ['Bella ciao']);
});

test('lets only authors and administrators remove a wish', async () => {
  await wish(ada, 1, 'Bella ciao');
  await wish(ben, 2, 'Kalinka');
  await wish(ben, 3, 'Katjuscha');
  assert.equal((await remove(ben, 1)).status, 403);
  assert.equal((await remove(ben, 2)).status, 200);
  assert.equal((await remove(ada, 3)).status, 200);
  assert.equal((await remove(ada, 3)).status, 200, 'somebody else was faster');
  assert.deepEqual(await textsOf(ben), ['Bella ciao']);
});
