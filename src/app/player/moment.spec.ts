import { Moment, placeAt } from './moment';

const LENGTHS = { prelude: 5000, verse: 20_000, verses: 3 };
const at = (part: Moment['part'], position: number, playing = true): Moment => ({
  part,
  position,
  playing,
  time: 1000,
});

describe('placeAt', () => {
  it('moves on within a verse', () => {
    expect(placeAt(at(1, 0.25), LENGTHS, 6000)).toEqual({ part: 1, position: 0.5 });
  });

  it('continues with the verse after the prelude', () => {
    expect(placeAt(at('prelude', 0.2), LENGTHS, 3000)).toEqual({ part: 'prelude', position: 0.6 });
    expect(placeAt(at('prelude', 0), LENGTHS, 16_000)).toEqual({ part: 0, position: 0.5 });
  });

  it('continues with later verses and ends after the last', () => {
    expect(placeAt(at(0, 0.5), LENGTHS, 36_000)).toEqual({ part: 2, position: 0.25 });
    expect(placeAt(at(2, 0.5), LENGTHS, 11_000)).toBeNull();
  });

  it('stays while paused, within the known verses', () => {
    expect(placeAt(at(1, 0.25, false), LENGTHS, 90_000)).toEqual({ part: 1, position: 0.25 });
    expect(placeAt(at(7, 0.25, false), LENGTHS, 90_000)).toEqual({ part: 2, position: 0.25 });
  });

  it('does not go back when the time is a little earlier', () => {
    expect(placeAt(at(1, 0.25), LENGTHS, 900)).toEqual({ part: 1, position: 0.25 });
  });
});
