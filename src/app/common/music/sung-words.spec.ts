import { abcjs } from './abcjs';
import { versesOf } from '../../song-viewer/lead-sheet';
import { notePlacesOf } from './sung-words';

const HEADER = 'X:1\nM:4/4\nL:1/4\nK:C\n';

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

describe('notePlacesOf', () => {
  const passes = (body: string) =>
    [...notePlacesOf(abcjs.parseOnly(HEADER + body)[0]).values()].map(
      ({ section, passes }) => `${section}:${passes.join()}`,
    );

  it('knows sections and passes of endings', () => {
    expect(passes('C |: D |1 E :|2 F || G |]')).toEqual(['0:0', '1:0,1', '1:0', '1:1', '2:0']);
  });

  it('repeats from the previous repeat sign when there is no opening one', () => {
    expect(passes('C :| D :| E |]')).toEqual(['0:0,1', '1:0,1', '2:0']);
  });

  it('separates repeats that touch', () => {
    expect(passes('|: C :: D :|')).toEqual(['0:0,1', '1:0,1']);
  });
});
