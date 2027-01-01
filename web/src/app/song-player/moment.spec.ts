import type { Moment } from '../common/music/place';
import { placeAt, placeInSong, positionInSong } from './moment';

const LENGTHS = { prelude: 5000, verse: 20_000, verses: 3, refrain: 0, refrains: 0 };
const WITH_REFRAIN = { ...LENGTHS, refrain: 8000, refrains: 1 };
const WITH_TWO_REFRAINS = { ...WITH_REFRAIN, refrains: 2 };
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

  it('returns to the refrain after the last verse', () => {
    expect(placeAt(at(2, 0.5), WITH_REFRAIN, 13_000)).toEqual({ part: 3, position: 0.25 });
    expect(placeAt(at(3, 0.25), WITH_REFRAIN, 5000)).toEqual({ part: 3, position: 0.75 });
    expect(placeAt(at(3, 0.25), WITH_REFRAIN, 7000)).toBeNull();
    expect(placeAt(at(3, 0.25, false), WITH_REFRAIN, 7000)).toEqual({ part: 3, position: 0.25 });
    expect(placeAt(at(3, 0.25), LENGTHS, 1000)).toBeNull();
  });

  it('plays the refrain for each verse that starts there', () => {
    expect(placeAt(at(2, 0.5), WITH_TWO_REFRAINS, 21_000)).toEqual({ part: 4, position: 0.25 });
    expect(placeAt(at(3, 0.5), WITH_TWO_REFRAINS, 7000)).toEqual({ part: 4, position: 0.25 });
    expect(placeAt(at(4, 0.5), WITH_TWO_REFRAINS, 5000)).toBeNull();
    expect(placeAt(at(7, 0.25, false), WITH_TWO_REFRAINS, 0)).toEqual({ part: 4, position: 0.25 });
  });

  it('stays while paused, within the known verses', () => {
    expect(placeAt(at(1, 0.25, false), LENGTHS, 90_000)).toEqual({ part: 1, position: 0.25 });
    expect(placeAt(at(7, 0.25, false), LENGTHS, 90_000)).toEqual({ part: 2, position: 0.25 });
  });

  it('does not go back when the time is a little earlier', () => {
    expect(placeAt(at(1, 0.25), LENGTHS, 900)).toEqual({ part: 1, position: 0.25 });
  });
});

describe('position in the song', () => {
  it('counts all verses', () => {
    expect(positionInSong({ part: 1, position: 0.5 }, LENGTHS)).toBe(0.5);
    expect(placeInSong(0.5, LENGTHS)).toEqual({ part: 1, position: 0.5 });
  });

  it('counts the refrain after the last verse', () => {
    expect(positionInSong({ part: 3, position: 0.5 }, WITH_REFRAIN)).toBeCloseTo(64 / 68);
    const place = placeInSong(64 / 68, WITH_REFRAIN);
    expect(place.part).toBe(3);
    expect(place.position).toBeCloseTo(0.5);
  });

  it('counts every verse that starts at the refrain', () => {
    expect(positionInSong({ part: 4, position: 0.5 }, WITH_TWO_REFRAINS)).toBeCloseTo(72 / 76);
    const place = placeInSong(72 / 76, WITH_TWO_REFRAINS);
    expect(place.part).toBe(4);
    expect(place.position).toBeCloseTo(0.5);
    expect(placeInSong(1, WITH_TWO_REFRAINS)).toEqual({ part: 4, position: 1 });
  });

  it('starts after the prelude and ends with the last part', () => {
    expect(positionInSong({ part: 'prelude', position: 0.5 }, LENGTHS)).toBe(0);
    expect(placeInSong(1, LENGTHS)).toEqual({ part: 2, position: 1 });
    expect(placeInSong(1, WITH_REFRAIN)).toEqual({ part: 3, position: 1 });
  });
});
