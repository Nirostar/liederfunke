import { abcjs } from '../common/music/abcjs';
import { readSungTune } from '../common/music/sung-words';
import { refrainOf, refrainVersesOf } from './refrain';

const HEADER = 'X:1\nM:4/4\nL:1/4\nK:C\n';
const WITH_SEGNO = `${HEADER}"C"C D|E F|\nw:1.~a b c d\nw:2.~e f g h\n!segno!G A|!fine!B !D.S.alfine!c|]\nw:1\\-2.~i j k l\nw:3.~m n o p\nw:4.~q r s t\n`;

const parse = (abc: string) => abcjs.parseOnly(abc)[0];
const notesOf = (abc: string) =>
  parse(abc)
    .lines.flatMap((line) => line.staff?.[0]?.voices?.[0] ?? [])
    .flatMap((item) =>
      item.el_type === 'note' ? [`${item.pitches?.[0].name}@${item.startChar}`] : [],
    );

describe('refrainOf', () => {
  it('reaches from the segno to Fine, with unchanged positions', () => {
    const refrain = refrainOf(parse(WITH_SEGNO), WITH_SEGNO)!;
    expect(notesOf(refrain.music)).toEqual(notesOf(WITH_SEGNO).slice(4, 7));
  });

  it('may start within a line', () => {
    const song = `${HEADER}C D|!segno!E F|!fine!G !D.S.alfine!A|]\n`;
    expect(notesOf(refrainOf(parse(song), song)!.music)).toEqual(notesOf(song).slice(2, 5));
  });

  it('reaches from the beginning to Fine for D.C.', () => {
    const song = `${HEADER}C !fine!D|E !D.C.alfine!F|]\n`;
    expect(notesOf(refrainOf(parse(song), song)!.music)).toEqual(notesOf(song).slice(0, 2));
  });

  it.each([
    '!segno!C !fine!D|E F|]',
    'C !fine!D|E !D.S.alfine!F|]',
    '!segno!C D|E !D.S.alfine!F|]',
  ])('does not exist when a mark is missing: %s', (notes) => {
    expect(refrainOf(parse(HEADER + notes), HEADER + notes)).toBeNull();
  });
});

describe('refrainVersesOf', () => {
  const count = (song: string) => {
    const tune = parse(song);
    return refrainVersesOf(readSungTune(tune, song), refrainOf(tune, song)!.start);
  };

  it('counts the last verses without words before the segno', () => {
    expect(count(WITH_SEGNO)).toBe(2);
  });

  it('is 0 when all verses are whole', () => {
    expect(count(WITH_SEGNO.replace(/w:[34].*\n/g, ''))).toBe(0);
    expect(count(`${HEADER}C !fine!D|\nw:a b\nE !D.C.alfine!F|]\nw:1.~a b\nw:2.~c d\n`)).toBe(0);
  });
});
