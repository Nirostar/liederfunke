import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeSong } from './show-song.mjs';

const SONG = `X:1
M:3/4
L:1/4
K:D
"D"D | F2 A | "G"B2 |
w:1.~We sing a song
w:2.~You hear it well
`;

test('names the key signature, the chords and the syllables of every verse', () => {
  const text = describeSong(SONG);
  assert.match(text, /lengths in 1\/4\. Key signature: F sharp, C sharp/);
  assert.match(text, /"D" +D +1 +1\. We \/ 2\. You/);
  assert.match(text, /A +1 +a \/ it/);
});

test('marks only the bars that are not full', () => {
  const bars = describeSong(SONG).match(/Bar .*/g);
  assert.match(bars[0], /Bar 1: 1 +<- not 3/);
  assert.match(bars[1], /^Bar 2: 3 +thin$/);
  assert.match(bars[2], /Bar 3: 2 +<- not 3/);
});
