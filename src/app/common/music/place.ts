/** The prelude, or the index of a verse. The refrain after the last verse has the next index. */
export type Part = 'prelude' | number;

export interface Place {
  readonly part: Part;
  /** Position within the part from 0 to 1. */
  readonly position: number;
}

/** Where the music is at a certain time. */
export interface Moment extends Place {
  readonly playing: boolean;
  /** Milliseconds on the clock of this phone. */
  readonly time: number;
}

/** A note in the ABC text, and the pass if it stands in a repeat. */
export interface SoundingNote {
  readonly start: number;
  readonly section: number;
  readonly pass: number;
}
