import type { Moment, Place } from '../common/music/place';

/** Durations in milliseconds. */
export interface Lengths {
  readonly prelude: number;
  readonly verse: number;
  readonly verses: number;
  /** The refrain after the last verse, or 0 for a song without one. */
  readonly refrain: number;
  /** How often the refrain is played after the last verse. */
  readonly refrains: number;
}

export const BEGINNING: Place = { part: 0, position: 0 };

/** The place that is reached at another time, or null when the song has ended by then. */
export function placeAt(moment: Moment, lengths: Lengths, time: number): Place | null {
  const { playing, part, position } = moment;
  if (!playing)
    return { part: part === 'prelude' ? 0 : Math.min(part, lastPart(lengths)), position };

  let elapsed = Math.max(0, time - moment.time);
  let verse = part === 'prelude' ? 0 : part;
  if (part === 'prelude') {
    elapsed += position * lengths.prelude;
    if (elapsed < lengths.prelude) return { part, position: elapsed / lengths.prelude };
    elapsed -= lengths.prelude;
  } else if (part >= lengths.verses) {
    return placeInRefrains(elapsed + (part - lengths.verses + position) * lengths.refrain, lengths);
  } else {
    elapsed += position * lengths.verse;
  }
  const untilRefrain = (lengths.verses - verse) * lengths.verse;
  if (elapsed >= untilRefrain) return placeInRefrains(elapsed - untilRefrain, lengths);
  verse += Math.floor(elapsed / lengths.verse);
  return { part: verse, position: (elapsed % lengths.verse) / lengths.verse };
}

/** The parts of a song without the prelude. Verse and refrain are measured in the same unit. */
export type SongParts = Omit<Lengths, 'prelude'>;

/** Position within the whole song from 0 to 1. */
export function positionInSong({ part, position }: Place, parts: SongParts): number {
  if (part === 'prelude') return 0;
  const { verse, verses, refrain } = parts;
  const reached =
    part >= verses
      ? verses * verse + (part - verses + position) * refrain
      : (part + position) * verse;
  return reached / songLength(parts);
}

/** The opposite of `positionInSong`. */
export function placeInSong(positionInSong: number, parts: SongParts): Place {
  const { verse, verses, refrain, refrains } = parts;
  const reached = positionInSong * songLength(parts);
  if (refrain && reached >= verses * verse) {
    const inRefrains = (reached - verses * verse) / refrain;
    const index = Math.min(refrains - 1, Math.floor(inRefrains));
    return { part: verses + index, position: Math.min(1, inRefrains - index) };
  }
  const part = Math.min(verses - 1, Math.floor(reached / verse));
  return { part, position: Math.min(1, reached / verse - part) };
}

function songLength({ verse, verses, refrain, refrains }: SongParts): number {
  return verses * verse + refrains * refrain;
}

function placeInRefrains(elapsed: number, { refrain, refrains, verses }: Lengths): Place | null {
  if (elapsed >= refrain * refrains) return null;
  const index = Math.floor(elapsed / refrain);
  return { part: verses + index, position: elapsed / refrain - index };
}

export function lastPart({ refrain, refrains, verses }: SongParts): number {
  return verses - 1 + (refrain ? refrains : 0);
}
