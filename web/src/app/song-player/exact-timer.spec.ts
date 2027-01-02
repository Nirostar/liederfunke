import { abcjs } from '../common/music/abcjs';
import { exactTimer } from './exact-timer';

const BARS = 200;
const TOLERATED_MILLISECONDS = 2;

describe('exactTimer', () => {
  it.each([
    ['2/4', '1/4=93', 100],
    ['2/4', '1/4=93', 90],
    ['6/8', '1/4=82', 100],
    ['4/4', '1/4=75', 85],
    ['3/4', '1/4=120', 100],
  ])(
    'shows every note of a long song when it sounds: %s, %s at %i percent',
    (metre, tempo, percent) => {
      const bar = metre === '6/8' ? 'CDE FGA|' : 'C'.repeat(Number(metre[0])) + '|';
      const length = metre === '6/8' ? '1/8' : '1/4';
      const music = `X:1\nM:${metre}\nL:${length}\nQ:${tempo}\nK:C\n${bar.repeat(BARS)}\n`;
      const tune = abcjs.renderAbc(document.createElement('div'), music)[0];
      const millisecondsPerMeasure = (tune.millisecondsPerMeasure() * 100) / percent;

      const { noteTimings } = exactTimer(tune, millisecondsPerMeasure, {});
      const shown = noteTimings.filter(({ type }) => type === 'event');
      const heard = heardAt(tune, millisecondsPerMeasure);

      expect(shown.length).toBe(heard.length);
      const delays = shown.map(({ milliseconds }, index) => Math.abs(milliseconds - heard[index]));
      expect(Math.max(...delays)).toBeLessThan(TOLERATED_MILLISECONDS);
    },
  );
});

/** When abcjs places each note in the sound, in milliseconds. */
function heardAt(
  tune: ReturnType<typeof abcjs.renderAbc>[0],
  millisecondsPerMeasure: number,
): number[] {
  const { tracks } = tune.setUpAudio({}) as unknown as {
    tracks: { cmd: string; start: number }[][];
  };
  const { num, den } = tune.getMeterFraction();
  return tracks[0]
    .filter(({ cmd }) => cmd === 'note')
    .map(({ start }) => (start * millisecondsPerMeasure) / (num / den!));
}
