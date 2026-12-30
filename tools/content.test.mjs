import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import abcjs from 'abcjs';
import { problemsOf, readSounds } from './check-songs.mjs';
import { readSongs } from '../server/src/songs.mjs';

const keysOf = (value, prefix = '') =>
  typeof value === 'string'
    ? [prefix]
    : Object.entries(value)
        .flatMap(([key, child]) => keysOf(child, `${prefix}.${key}`))
        .sort();

test('all languages contain the same texts', async () => {
  const read = async (file) =>
    keysOf(JSON.parse(await readFile(`web/public/i18n/${file}`, 'utf8')));
  const english = await read('en.json');
  for (const file of await readdir('web/public/i18n'))
    assert.deepEqual(await read(file), english, file);
});

test('the example songs have no problems', async () => {
  const sounds = await readSounds();
  for (const { id, abc } of await readSongs('songs'))
    assert.deepEqual(problemsOf(abc, sounds), [], id);
});

test('switching the melody off keeps the chords', async () => {
  for (const { id, abc } of await readSongs('songs')) {
    const { tracks } = abcjs
      .parseOnly(abc)[0]
      .setUpAudio({ voicesOff: true, program: 0, chordprog: 24, bassprog: 24 });
    const instruments = new Set(
      tracks
        .flat()
        .filter((event) => event.cmd === 'note' && event.volume !== 0)
        .map((event) => event.instrument),
    );
    assert.deepEqual([...instruments], [24], id);
  }
});
