import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problemsOf, readSounds } from './check-songs.mjs';

const GOOD = `X:1
T:Scale
C:traditional
% words: traditional
% language: en
% prelude: LAST_LINE
M:4/4
L:1/4
K:C
"C"C D E F | "G"G4 |
w:1.~One two three four five
w:2.~Six sev-en eight nine
`.replace('Six sev-en eight nine', 'Six se-ven eight nine');

const sounds = await readSounds();
const problemsAfter = (search, replacement) => {
  assert.ok(GOOD.includes(search), search);
  return problemsOf(GOOD.replace(search, replacement), sounds).join('\n');
};

test('accepts a complete song', () => {
  assert.deepEqual(problemsOf(GOOD, sounds), []);
});

test('demands every value, even where the app has a default', () => {
  assert.match(problemsAfter('% prelude: LAST_LINE\n', ''), /"% prelude:" is missing/);
  assert.match(problemsAfter('% language: en', '% language: English'), /"% language:"/);
  assert.match(problemsAfter('C:traditional', 'C:'), /"C:"/);
});

test('finds verses that do not fit the notes', () => {
  assert.match(problemsAfter('Six se-ven', 'Six seven'), /line 1: a verse has too few syllables/);
  assert.match(problemsAfter('G4 |', 'G3 |'), /1\.750 bars/);
});

test('finds words that change on a repeat', () => {
  const repeated = 'w:2.~Six se-ven eight nine\nw:a b c d e\nw:a b c d e\nC D E F | G4 |\n';
  const withRefrain = `${repeated}w:1.~a b c d e\nw:2.~a b c d e\n`;
  assert.match(
    problemsAfter('w:2.~Six se-ven eight nine\n', withRefrain),
    /line 2 has 2 verses, but the song has 4/,
  );
});

test('finds a voice that starts too early', () => {
  const twoVoices = (second) =>
    problemsAfter('"C"C D E F | "G"G4 |', `V:1\n"C"C D E F | "G"G4 |\nV:2\n${second}\nV:1`);
  assert.equal(twoVoices('z4 | E4 |'), '');
  assert.match(twoVoices('E4 |'), /the voices have 2 and 1 bar lines/);
});

test('finds chords and notes without a sound', () => {
  assert.match(problemsAfter('"G"G4', '"H7"G4'), /the chord "H7" cannot be played/);
  assert.match(problemsAfter('"G"G4', "\"G\"g''''4"), /there is no sound for acoustic_grand_piano/);
});

test('checks the notes of a prelude of its own', () => {
  assert.equal(problemsAfter('LAST_LINE', '"C"C2 E2 |'), '');
  assert.match(problemsAfter('LAST_LINE', 'last line'), /^prelude: /m);
});

test('reports a file without notes', () => {
  assert.match(problemsOf('T:Empty\n', sounds).join('\n'), /there are no notes/);
});
