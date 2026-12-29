import { abcjs } from '../music/abcjs';
import { keyOf, versesOf } from '../../song-viewer/lead-sheet';
import { parseSong, searchable } from './song';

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

describe('parseSong', () => {
  it('reads the metadata', () => {
    expect(song).toMatchObject({
      title: 'Test Song',
      composer: 'Somebody, 1800',
      lyricist: 'Someone Else',
      language: 'de',
      categories: ['Church songs', 'Winter'],
      firstLine: 'Stille Nacht',
    });
  });

  it.each(['', '% category: NONE\n', '% category: ,\n'])('has no category for "%s"', (line) => {
    const abc = ABC.replace('% category: Church songs, Winter\n', line);
    expect(parseSong({ id: 'test', abc }).categories).toEqual([]);
  });

  it('finds words that the notation splits', () => {
    expect(song.searchText).toContain(searchable('STILLE nacht'));
    expect(searchable("Süße Höh'n")).toBe('susse hohn');
  });

  it('separates verses that are not aligned to the notes', () => {
    expect(song.extraVerses).toEqual([
      { label: '3', lines: ['Third verse', 'goes on'] },
      { label: '4', lines: ['Fourth verse'] },
    ]);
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
