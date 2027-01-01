import { abcjs } from '../common/music/abcjs';
import { notePlacesOf } from '../common/music/sung-words';
import { inPlayedOrder } from './passes';

const HEADER = 'X:1\nM:4/4\nL:1/4\nK:C\n';

describe('inPlayedOrder', () => {
  it.each([
    ['no repeat', 'C D E F | G A B c |]'],
    ['two passes', '|: C D E F :| G A B c |]'],
    ['first and second ending', '|: C D E F |[1 G4 :|[2 A4 | B4 |]'],
    ['second ending on a new line', '|: C D E F |[1 G4 :|\n[2 A4 || B4 | c4 |]'],
    ['three passes', '|: C D E F |[1,2 G4 :|[3 A4 |]\n|: B4 | c4 :|'],
    ['three passes with a pickup', '|: C | D E F G | A2 B[1-2 c :|[3 z |]\n|: d | e f g a | b3 :|'],
  ])('shows the notes in the order in which they sound: %s', (_, notes) => {
    const tune = abcjs.parseOnly(HEADER + notes)[0];
    const places = notePlacesOf(tune);
    const items = tune.lines.flatMap((line) => line.staff?.[0]?.voices?.[0] ?? []);

    const shown = inPlayedOrder(items, (item) =>
      places.get((item as { startChar: number }).startChar),
    )
      .filter((item) => item.el_type === 'note' && item.pitches)
      .map((item) => (item as { startChar: number }).startChar);

    expect(shown).toEqual(heardNotes(tune));
  });
});

function heardNotes(tune: ReturnType<typeof abcjs.parseOnly>[0]): number[] {
  const { tracks } = tune.setUpAudio({}) as unknown as {
    tracks: { cmd: string; startChar: number }[][];
  };
  return tracks[0].filter(({ cmd }) => cmd === 'note').map(({ startChar }) => startChar);
}
