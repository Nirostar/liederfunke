import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import abcjs from 'abcjs';
import { readSongs } from './songs.mjs';

/** The notes of a prelude that a song file contains, as a tune of its own. Keywords repeat notes of the song. */
function ownPrelude({ id, abc }) {
  const notes = [...abc.matchAll(/^% prelude:(.*)$/gm)].map((match) => match[1]).join(' ');
  if (/^\s*(LAST_LINE|LAST_[1-9]\d*_BARS|NONE)\s*$/.test(notes)) return [];
  const header = abc.slice(0, abc.search(/^K:.*$/m)) + /^K:.*$/m.exec(abc)[0];
  const prelude = `${header}\n${notes}\n`;
  assert.equal(abcjs.parseOnly(prelude)[0].warnings, undefined, `prelude of ${id}`);
  return [{ id: `prelude of ${id}`, abc: prelude }];
}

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

test('all songs are valid ABC with complete metadata', async () => {
  for (const { id, abc } of await readSongs('songs')) {
    const [tune] = abcjs.parseOnly(abc);
    assert.equal(tune.warnings, undefined, id);
    for (const field of [/^T:./m, /^C:./m, /^% words: ./m, /^% language: \w\w$/m, /^% prelude: ./m])
      assert.match(abc, field, id);
  }
});

test('the last bar and the pickup of the next verse make a whole bar', async () => {
  for (const { id, abc } of await readSongs('songs')) {
    const [tune] = abcjs.parseOnly(abc);
    const { num, den } = tune.getMeterFraction();
    const bars = (tune.setUpAudio().totalDuration * den) / num;
    assert.ok(Math.abs(bars - Math.round(bars)) < 0.001, `${id} has ${bars} bars`);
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

  const songs = await readSongs('songs');
  for (const { id, abc } of [...songs, ...songs.flatMap(ownPrelude)]) {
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
