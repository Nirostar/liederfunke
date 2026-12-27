import type { TuneObject } from 'abcjs';
import { notesOf } from '../songs/lead-sheet';

const NO_BREAK_SPACE = '\u00a0';

/** abcjs puts notes so close together that words touch. A space that belongs to the word keeps them apart. */
export function spaceWords(tune: TuneObject): void {
  for (const line of tune.lines) {
    for (const note of notesOf(line.staff?.[0]?.voices?.[0] ?? [])) {
      for (const sung of note.lyric ?? []) {
        if (sung.syllable.trim() && sung.divider === ' ') sung.syllable += NO_BREAK_SPACE;
      }
    }
  }
}
