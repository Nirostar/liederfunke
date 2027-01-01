// The song check in `tools/` runs this file directly with Node, so it may import only types.
import type { TuneObject, VoiceItem } from 'abcjs';
import type { SungTune } from '../common/music/sung-words';

export const FINE = 'fine';
export const SEGNO = 'segno';
export const RETURN_TO_BEGINNING = 'D.C.alfine';
export const RETURN_TO_SEGNO = 'D.S.alfine';

/** The part of a song that is played again after the last verse. */
export interface Refrain {
  /** A tune of its own, in which each note has the same position as in the song. */
  readonly music: string;
  /** Where the refrain starts and ends in the ABC text of the song. */
  readonly start: number;
  readonly end: number;
}

/** The refrain of a song that returns to its beginning or to the segno at the end, or null. */
export function refrainOf(tune: TuneObject, music: string): Refrain | null {
  const notes = tune.lines
    .flatMap((line) => line.staff?.[0]?.voices?.[0] ?? [])
    .filter((item) => item.el_type === 'note');
  const marked = (mark: string) => notes.find((note) => hasMark(note, mark));
  const fine = marked(FINE);
  if (!fine) return null;
  const end = fine.endChar;
  if (marked(RETURN_TO_BEGINNING))
    return { music: `${music.slice(0, end)}\n`, start: notes[0].startChar, end };
  const segno = marked(SEGNO);
  if (!segno || !marked(RETURN_TO_SEGNO) || segno.startChar >= end) return null;
  const start = segno.startChar;
  return { music: `${silentUntil(music, start).slice(0, end)}\n`, start, end };
}

/** How many of the last verses have words only from the refrain on, so that they start there. */
export function refrainVersesOf({ lines, verseLabels }: SungTune, start: number): number {
  const linesBefore = lines.filter(({ notes }) => notes[0].startChar < start);
  const lastWholeVerse = verseLabels.findLastIndex((_, verse) =>
    linesBefore.some(({ words }) => words[verse].some((lyric) => lyric !== undefined)),
  );
  return lastWholeVerse < 0 ? 0 : verseLabels.length - 1 - lastWholeVerse;
}

/** Turns the notes before a position into comments and spaces, so that all later ones keep their position. */
function silentUntil(music: string, position: number): string {
  const bodyStart = music.indexOf('\n', music.search(/^K:/m)) + 1;
  const lineStart = music.lastIndexOf('\n', position - 1) + 1;
  const linesBefore = music.slice(bodyStart, lineStart).replace(/^./gm, '%');
  return [
    music.slice(0, bodyStart),
    linesBefore,
    ' '.repeat(position - lineStart),
    music.slice(position),
  ].join('');
}

function hasMark(item: VoiceItem, mark: string): boolean {
  const { decoration = [] } = item as { decoration?: readonly string[] };
  return decoration.includes(mark);
}
