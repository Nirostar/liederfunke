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
