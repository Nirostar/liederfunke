import { abcjs } from '../common/music/abcjs';
import { parseSong } from '../common/songs/song';
import { keyOf, versesOf } from './lead-sheet';

const HEADER = 'X:1\nM:4/4\nL:1/4\nK:C\n';
const ABC = `X:1
T:Test Song
C:Somebody, 1800
% words: Someone Else
% language: de
% category: Church songs, Winter
M:4/4
L:1/4
K:A
"A"A B "E"c d|
w:1.~Stil--le Nacht
w:2.~Hir-ten erst da
"D"A A z A|
w:Hal-le-lu
W:3. Third verse
W:goes on
W:
W:4. Fourth verse
`;

const song = parseSong({ id: 'test', abc: ABC });
const verses = versesOf(abcjs.parseOnly(song.music)[0], song.music);
const textOf = (line: (typeof verses)[0]['lines'][0]) =>
  line.map((word) => word.map((syllable) => syllable.text).join('')).join(' ');

/** The text of each verse, with one entry for each line shown. */
function read(body: string): Record<string, string[]> {
  const abc = HEADER + body;
  const verses = versesOf(abcjs.parseOnly(abc)[0], abc);
  return Object.fromEntries(
    verses.map(({ label, lines }) => [
      label,
      lines.map((line) => line.map((word) => word.map(({ text }) => text).join('')).join(' ')),
    ]),
  );
}

describe('words of repeats', () => {
  it('continues a numbered verse with the next pass', () => {
    expect(read('|: C D :|\nw:1.~a b\nw:c d\nw:2.~e f\nw:g h\nE F |]\nw:x y')).toEqual({
      1: ['a b', 'c d', 'x y'],
      2: ['e f', 'g h', 'x y'],
    });
  });

  it('shows a repeat with the same words once', () => {
    expect(read('|: C D :|\nw:1.~a b\nw:2.~e f')).toEqual({ 1: ['a b'], 2: ['e f'] });
  });

  it('reads lines without numbers as passes when there is only one verse', () => {
    expect(read('C D |\nw:o p\n|: C D :|\nw:a b\nw:c d')).toEqual({ '': ['o p', 'a b', 'c d'] });
  });

  it('gives a range of numbers to each of its verses', () => {
    expect(read('|: C D :|\nw:1\\-2.~a b\nw:1.~c d\nw:2.~e f')).toEqual({
      1: ['a b', 'c d'],
      2: ['a b', 'e f'],
    });
  });

  it('follows a comment that names the pass', () => {
    const verses = 'C D |\nw:1.~o p\nw:2.~q r\n';
    expect(read(`${verses}|: C D :|\nw:a b\n% pass: 2\nw:c d`)).toEqual({
      1: ['o p', 'a b', 'c d'],
      2: ['q r', 'a b', 'c d'],
    });
    expect(read(`${verses}|: C D :|\nw:a b\n% pass: 2\nw:c d\nw:e f\n% pass: 2\nw:g h`)).toEqual({
      1: ['o p', 'a b', 'c d'],
      2: ['q r', 'e f', 'g h'],
    });
  });

  it('uses the ending that belongs to the pass', () => {
    expect(read('|: C D |1 E :|2 F |]\nw:a b c *\nw:d e * f')).toEqual({ '': ['a b c', 'd e f'] });
  });

  it('leaves out a note after a rest', () => {
    expect(read('|: C z |1 D z E :|2 F |]\nw:a b ~ ~\nw:c ~ ~ d')).toEqual({ '': ['a b', 'c d'] });
  });

  it('repeats only the part of a line that stands between the signs', () => {
    expect(read('C |: D E :| F |]\nw:a b c d\nw:* e f')).toEqual({ '': ['a b c', 'e f d'] });
  });
});

describe('versesOf', () => {
  it('joins syllables to words and removes the verse numbers', () => {
    expect(verses.map((verse) => verse.label)).toEqual(['1', '2']);
    expect(textOf(verses[0].lines[0])).toBe('Stille Nacht');
    expect(textOf(verses[1].lines[0])).toBe('Hirten erst da');
  });

  it('repeats a line with a single text in every verse', () => {
    expect(textOf(verses[1].lines[1])).toBe('Hallelu');
  });

  it('keeps chords at their syllables', () => {
    const [, nacht] = verses[1].lines[0];
    expect(nacht[0]).toMatchObject({ text: 'erst', chord: 'E' });
  });
});

describe('keyOf', () => {
  it('follows the transposition', () => {
    expect(keyOf(abcjs.parseOnly(song.music, { visualTranspose: 1 })[0])).toEqual({
      note: 'B♭',
      minor: false,
    });
  });
});
