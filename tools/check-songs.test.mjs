import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problemsOf, readSounds } from './check-songs.mjs';

const GOOD = `X:1
T:Scale
C:traditional
% words: traditional
% language: en
% category: NONE
% visibility: PRIVATE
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
  assert.match(problemsAfter('% category: NONE\n', ''), /"% category:" is missing/);
  assert.match(problemsAfter('% visibility: PRIVATE\n', ''), /"% visibility:" is missing/);
  assert.match(problemsAfter('PRIVATE', 'public'), /"% visibility:"/);
  assert.match(problemsAfter('% language: en', '% language: English'), /"% language:"/);
  assert.match(problemsAfter('C:traditional', 'C:'), /"C:"/);
});

test('finds verses that do not fit the notes', () => {
  assert.match(problemsAfter('Six se-ven', 'Six seven'), /line 1: a verse has too few syllables/);
  assert.match(problemsAfter('G4 |', 'G3 |'), /1\.750 bars/);
});

const problemsOfRepeat = (words) =>
  problemsOf(`${GOOD}|: C D E F | G4 :|\n${words}\n`, sounds).join('\n');

test('accepts a repeat with words for every pass of every verse', () => {
  assert.equal(problemsOfRepeat('w:1.~a b c d e\nw:f g h i j\nw:2.~a b c d e\nw:f g h i j'), '');
});

test('finds verses with words for different numbers of passes', () => {
  const words = 'w:1.~a b c d e\nw:f g h i j\nw:2.~a b c d e';
  assert.match(problemsOfRepeat(words), /line 2: some verses have words for more passes/);
});

test('asks for a comment when words could be verses or passes', () => {
  assert.match(problemsOfRepeat('w:a b c d e\nw:f g h i j'), /line 2: the words could be verses/);
  assert.equal(problemsOfRepeat('w:a b c d e\n% pass: 2\nw:f g h i j'), '');
});

test('finds jumps that are not played', () => {
  const withMarks = (first, last) =>
    problemsOf(`${GOOD}C4 |${first}D4 |\nE4 |${last}F4 |]\n`, sounds).join('\n');
  assert.equal(withMarks('!fine!', '!D.C.alfine!'), '');
  assert.match(withMarks('', '!D.C.alfine!'), /"!D.C.alfine!" does nothing without "!fine!"/);
  assert.match(withMarks('!fine!', ''), /"!fine!" does nothing without "!D.C.alfine!"/);
  assert.match(withMarks('!segno!', '!D.S.alcoda!'), /does not play "!D.S.alcoda!"/);
});

test('accepts verses that start at the segno', () => {
  const words = (rows) => rows.map((row, index) => `w:${index + 1}.~${row}`).join('\n');
  const song = (first, second, fields = '') =>
    problemsOf(
      `${GOOD}${fields}C2 D2 |\n${words(first)}\n!segno!E2 F2 |G2 !fine!z2 | !D.S.alfine!z4 |]\n${words(second)}\n`,
      sounds,
    ).join('\n');
  assert.equal(song(['a b', 'c d'], ['e f g', 'h i j', 'k l m']), '');
  assert.match(song(['a b', 'c'], ['e f g', 'h i j', 'k l m']), /too few syllables/);
  assert.match(
    song(['a b', 'c d'], ['e f g', 'h i j', 'k l m'], '[K:D]'),
    /must not change before "!segno!"/,
  );
  assert.match(
    problemsOf(`${GOOD}!segno!C4 | !D.S.alfine!D4 |]\n`, sounds).join('\n'),
    /does nothing without "!fine!"/,
  );
});

test('finds a refrain that does not end with a whole bar', () => {
  const abc = `${GOOD}C4 | D2 !fine!z z |\nE4 | !D.C.alfine!F4 |]\n`;
  assert.match(problemsOf(abc, sounds).join('\n'), /up to "!fine!": 3\.750 bars/);
});

test('accepts another tempo only at the beginning of a bar', () => {
  assert.equal(problemsAfter('"G"G4', '[Q:1/4=70]"G"G4'), '');
  assert.match(problemsAfter('D E F', 'D [Q:1/4=70]E F'), /line 1: the tempo changes within a bar/);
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
