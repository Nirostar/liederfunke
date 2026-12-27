import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import abcjs from 'abcjs';
import { readSongs } from './songs.mjs';

const keysOf = (value, prefix = '') =>
  typeof value === 'string'
    ? [prefix]
    : Object.entries(value)
        .flatMap(([key, child]) => keysOf(child, `${prefix}.${key}`))
        .sort();

test('all languages contain the same texts', async () => {
  const read = async (file) => keysOf(JSON.parse(await readFile(`public/i18n/${file}`, 'utf8')));
  const english = await read('en.json');
  for (const file of await readdir('public/i18n'))
    assert.deepEqual(await read(file), english, file);
});

test('all songs are valid ABC with the metadata that shows they are in the public domain', async () => {
  for (const { id, abc } of await readSongs('songs')) {
    const [tune] = abcjs.parseOnly(abc);
    assert.equal(tune.warnings, undefined, id);
    for (const field of [/^T:./m, /^C:./m, /^% words: ./m, /^% language: \w\w$/m])
      assert.match(abc, field, id);
  }
});

test('all verses of a line have a syllable, or a mark for a held note, for the same notes', async () => {
  for (const { id, abc } of await readSongs('songs')) {
    abcjs.parseOnly(abc)[0].lines.forEach((line, index) => {
      const notes = line.staff?.[0].voices[0].filter((item) => item.pitches) ?? [];
      const verses = Math.max(0, ...notes.map((note) => note.lyric?.length ?? 0));
      const incomplete = notes.filter((note) => (note.lyric?.length ?? 0) !== verses);
      const words = incomplete.map((note) => note.lyric?.map(({ syllable }) => syllable));
      assert.deepEqual(words, [], `${id}, line ${index + 1}: a verse has too few syllables`);
    });
  }
});

test('there is a sound for every note of every song in every key', async () => {
  const PIANO = 0;
  const NYLON_GUITAR = 24;
  const MAX_TRANSPOSE = 6;
  const folders = {
    [PIANO]: 'acoustic_grand_piano-mp3',
    [NYLON_GUITAR]: 'acoustic_guitar_nylon-mp3',
  };
  const sounds = {};
  for (const [program, folder] of Object.entries(folders))
    sounds[program] = new Set(await readdir(`public/soundfont/${folder}`));

  for (const { id, abc } of await readSongs('songs')) {
    const { tracks } = abcjs
      .parseOnly(abc)[0]
      .setUpAudio({ program: PIANO, chordprog: NYLON_GUITAR, bassprog: NYLON_GUITAR });
    for (const { instrument, pitch } of tracks.flat().filter((event) => event.cmd === 'note')) {
      for (let shift = -MAX_TRANSPOSE; shift <= MAX_TRANSPOSE; shift++) {
        const file = `${abcjs.synth.pitchToNoteName[pitch + shift]}.mp3`;
        assert.ok(sounds[instrument].has(file), `${id} needs ${file} of ${folders[instrument]}`);
      }
    }
  }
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
