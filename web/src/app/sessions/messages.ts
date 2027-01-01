import type { Part } from '../common/music/place';
import type { SongFile } from '../common/songs/song';

/** What everybody in a session sees. The server checks the same fields. */
export interface SessionState {
  readonly song: string;
  readonly transpose: number;
  /** Percentage of the tempo in the song. */
  readonly tempo: number;
  readonly playing: boolean;
  readonly part: Part;
  readonly position: number;
  /** Time of the server at which the position is reached. */
  readonly at: number;
}

export interface People {
  readonly count: number;
  readonly hasLeader: boolean;
}

/** Claims the lead, returns with the number of an earlier lead, or follows. */
export type Lead = 'claim' | number | undefined;

export type ServerMessage =
  | { type: 'role'; leads: boolean; term?: number; publicUrl?: string }
  | { type: 'state'; state: SessionState }
  /** The open song, for guests who may not see it otherwise. */
  | { type: 'song'; song: SongFile }
  /** The leader is not signed in and may not open this song for the others. */
  | { type: 'refused'; song: string }
  | { type: 'time'; sent: number; server: number }
  | ({ type: 'people' } & People);

export type ClientMessage =
  | { type: 'join'; session: string; lead: Lead }
  | { type: 'state'; state: SessionState }
  | { type: 'time'; sent: number };
