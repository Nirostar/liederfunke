import { abcjs } from '../common/music/abcjs';
import { preludeOf } from './prelude';

const HEADER = 'X:1\nM:2/4\nL:1/4\nQ:1/4=90\nK:G\n';
const TUNE = `${HEADER}D|"G"GA|Bc|\nw:Off we go a-gain\nd|"D"d>c|"G"BA|"D7"AF|"G"G|]\nw:here we end the song at last\n`;

const notesOf = (abc: string | null) => abc?.split('\n').slice(5, -1).join('\n');
const pitches = (abc: string | null) =>
  abcjs
    .parseOnly(abc!)[0]
    .lines.flatMap((line) => line.staff![0].voices![0])
    .flatMap((item) => (item.el_type === 'note' ? (item.pitches ?? []).map((p) => p.name) : []))
    .join('');

describe('preludeOf', () => {
  it.each(['', 'LAST_LINE', 'last line'])('is the last line for "%s"', (prelude) => {
    expect(preludeOf({ music: TUNE, prelude })).toBe(`${HEADER}d|"D"d>c|"G"BA|"D7"AF|"G"G|\n`);
  });

  it.each(['LAST_3_BARS', 'last 3 bars'])('is the last bars for "%s"', (prelude) => {
    expect(notesOf(preludeOf({ music: TUNE, prelude }))).toBe('"G"BA|"D7"AF|"G"G|');
  });

  it('leaves out the words when the bars span several lines', () => {
    const prelude = preludeOf({ music: TUNE, prelude: 'LAST_6_BARS' });
    expect(abcjs.parseOnly(prelude!)[0].warnings).toBeUndefined();
    expect(pitches(prelude)).toBe('BcddcBAAFG');
  });

  it('does not exist for a song that asks for none', () => {
    expect(preludeOf({ music: TUNE, prelude: 'none' })).toBeNull();
  });

  it('is the notes of the song file', () => {
    expect(preludeOf({ music: TUNE, prelude: '"C"c2|"G"B2|' })).toBe(`${HEADER}"C"c2|"G"B2|\n`);
  });

  it.each(['LAST_LINES', 'LAST_0_BARS', 'something nice', '|'])(
    'is the last line when "%s" cannot be read',
    (prelude) => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      expect(notesOf(preludeOf({ music: TUNE, prelude }))).toBe('d|"D"d>c|"G"BA|"D7"AF|"G"G|');
    },
  );

  it('contains only the last ending and no repeat', () => {
    const music = `${HEADER}GA|\n|:Bc|1dd:|2(3BAG G|]\n`;
    expect(notesOf(preludeOf({ music, prelude: '' }))).toBe('|Bc||(3BAG G|');
    expect(pitches(preludeOf({ music, prelude: '' }))).toBe('BcBAGG');
  });

  it('keeps the endings of separate repeats apart', () => {
    const music = `${HEADER}|:GA|1BB:|2cc|:de|1ff:|2gg|]\n`;
    expect(pitches(preludeOf({ music, prelude: '' }))).toBe('GAccdegg');
  });

  it('ends at Fine where the song returns to its beginning', () => {
    const music = `${HEADER}GA|\nBc|d!fine!z|\nef|!D.C.alfine!g2|]\n`;
    expect(pitches(preludeOf({ music, prelude: '' }))).toBe('Bcd');
    expect(pitches(preludeOf({ music, prelude: 'LAST_1_BARS' }))).toBe('d');
  });

  it('uses the key and tempo that apply at the end of the song', () => {
    const music = `${HEADER}GA|\nK:D\nQ:1/4=60\nde|\nfd|]\n`;
    expect(preludeOf({ music, prelude: '' })).toContain('Q:1/4=60\nK:D\n');
  });
});
