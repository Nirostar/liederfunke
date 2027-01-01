import type { TuneObject } from 'abcjs';
import { abcjs } from '../../common/music/abcjs';
import { removeRepeatedNaturals } from './line-keys';
import { splitPhrases } from './split-phrases';

const HEADER = 'X:1\nT:Test\nM:2/4\nL:1/4\nK:E\n';

const parse = (music: string) => abcjs.parseOnly(HEADER + music)[0];

const signs = (accidentals: readonly { acc: string; note: string }[] = []) =>
  accidentals.map(({ acc, note }) => `${acc} ${note.toLowerCase()}`).sort();

const keysOfLines = (tune: TuneObject) =>
  tune.lines.map((line) => signs(line.staff![0].key?.accidentals));

const E_MAJOR = ['sharp c', 'sharp d', 'sharp f', 'sharp g'];
const A_MAJOR = ['sharp c', 'sharp f', 'sharp g'];

describe('removeRepeatedNaturals', () => {
  it('shows only the new key on the lines after a change', () => {
    const tune = parse('EF|[K:A]GA|\nAB|[K:C]cd|\nef|]\n');
    removeRepeatedNaturals(tune);
    expect(keysOfLines(tune)).toEqual([E_MAJOR, A_MAJOR, []]);
  });

  it('keeps the naturals where the key changes', () => {
    const tune = parse('EF|[K:A]GA|\nAB|]\n');
    removeRepeatedNaturals(tune);
    const change = tune.lines[0].staff![0].voices![0].find((item) => item.el_type === 'key');
    expect(signs(change?.accidentals)).toEqual(['natural d', ...A_MAJOR]);
  });

  it('shows the new key where a long line is broken after a change', () => {
    const tune = parse('EF|[K:A]GA|AB|cd|]\n');
    splitPhrases(tune, 2);
    removeRepeatedNaturals(tune);
    expect(keysOfLines(tune)).toEqual([E_MAJOR, A_MAJOR]);
  });
});
