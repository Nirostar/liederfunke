import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sungNotes } from './notes.mjs';

const song = (body) => `X:1\nM:2/4\nL:1/4\nQ:1/4=90\nK:F\n${body}\n`;

test('numbers the notes of every line and names their syllables', () => {
  const notes = sungNotes(song('F | G B |\nw:We sing now\nA2 |\nw:here'));
  assert.deepEqual(
    notes.map(({ id, word, pitch }) => [id, word, pitch]),
    [
      ['1.1', 'We', 65],
      ['1.2', 'sing', 67],
      ['1.3', 'now', 70],
      ['2.1', 'here', 69],
    ],
  );
});

test('joins tied notes, also across lines', () => {
  const notes = sungNotes(song('F G- | G A- |\nA2 | F2 |'));
  assert.deepEqual(
    notes.map(({ id, beats, parts }) => [id, beats, parts]),
    [
      ['1.1', 1, [1]],
      ['1.2', 2, [1, 1]],
      ['1.3', 3, [1, 2]],
      ['2.1', 2, [2]],
    ],
  );
});

test('leaves out rests but keeps their time', () => {
  const notes = sungNotes(song('F z | G2 |'));
  assert.equal(notes.length, 2);
  assert.ok(notes[1].at > notes[0].at + notes[0].length * 1.5);
});

test('lets notes after a slower tempo take longer', () => {
  const [fast, slow] = sungNotes(song('F2 | [Q:1/4=45]G2 |'));
  assert.ok(Math.abs(slow.length / fast.length - 2) < 0.01);
  assert.equal(slow.beats, fast.beats);
});

test('lists a repeated section once', () => {
  assert.equal(sungNotes(song('|: F G :| A2 |')).length, 3);
});

test('reads the words of another verse', () => {
  const body = 'F G |\nw:one two\nw:three four';
  assert.deepEqual(
    sungNotes(song(body), 1).map(({ word }) => word),
    ['three', 'four'],
  );
});

test('refuses songs with several voices', () => {
  assert.throws(() => sungNotes(song('V:1\nF G |\nV:2\nA B |')), /more than one voice/);
});
