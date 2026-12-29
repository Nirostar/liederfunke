import { abcjs } from './abcjs';
import { notePlacesOf } from './sung-words';

const HEADER = 'X:1\nM:4/4\nL:1/4\nK:C\n';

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
