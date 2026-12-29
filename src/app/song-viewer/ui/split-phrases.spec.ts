import type { TuneObject } from 'abcjs';
import { abcjs } from '../../common/music/abcjs';
import { longestLineInBars, splitPhrases } from './split-phrases';

const HEADER = 'X:1\nT:Test\nM:2/4\nL:1/4\nK:C\n';

const parse = (music: string) => abcjs.parseOnly(HEADER + music)[0];

const notesByLine = (tune: TuneObject) =>
  tune.lines.map((line) =>
    line
      .staff![0].voices![0].filter((item) => item.el_type === 'note')
      .map((note) => (HEADER + NOTES)[note.startChar])
      .join(''),
  );

const NOTES = 'CD|EF|GA|Bc|\nde|fg|]\n';

describe('splitPhrases', () => {
  it('breaks only lines that are too long, and only at bar lines', () => {
    const tune = parse(NOTES);
    splitPhrases(tune, 2);
    expect(notesByLine(tune)).toEqual(['CDEF', 'GABc', 'defg']);
  });

  it('spreads the bars evenly', () => {
    const tune = parse(NOTES);
    splitPhrases(tune, 3);
    expect(notesByLine(tune)).toEqual(['CDEF', 'GABc', 'defg']);
  });

  it('shows the meter only once and the clef on every line', () => {
    const tune = parse(NOTES);
    splitPhrases(tune, 1);
    expect(tune.lines.filter((line) => line.staff![0].meter)).toHaveLength(1);
    expect(tune.lines.filter((line) => line.staff![0].clef)).toHaveLength(6);
  });

  it('counts neither an opening repeat sign nor a phrase that ends within a bar as an extra line', () => {
    const tune = parse('|:CD|EF|G\nA|Bc:|\n');
    expect(longestLineInBars(tune)).toBe(3);
    splitPhrases(tune, 1);
    expect(tune.lines).toHaveLength(5);
  });

  it('moves the start of an ending to the new line', () => {
    const tune = parse('|:CD|EF|1GA:|\n');
    splitPhrases(tune, 2);
    const endings = tune.lines.map((line) =>
      line.staff![0].voices![0].map((item) => item.el_type === 'bar' && item.startEnding),
    );
    expect(endings[0]).not.toContain('1');
    expect(endings[1][0]).toBe('1');
  });
});
