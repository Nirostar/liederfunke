// The song check in `server/` runs this file directly with Node, so it may import only types.
import type { TuneObject, VoiceItem } from 'abcjs';

export const FINE = 'fine';
export const RETURN_TO_BEGINNING = 'D.C.alfine';

/** The ABC text up to "Fine" for a song that returns to its beginning at the end, or null. */
export function refrainOf(tune: TuneObject, music: string): string | null {
  const items = tune.lines.flatMap((line) => line.staff?.[0]?.voices?.[0] ?? []);
  const fine = items.find((item) => hasMark(item, FINE));
  if (!fine || !('endChar' in fine) || !items.some((item) => hasMark(item, RETURN_TO_BEGINNING)))
    return null;
  return `${music.slice(0, fine.endChar)}\n`;
}

function hasMark(item: VoiceItem, mark: string): boolean {
  const { decoration = [] } = item as { decoration?: readonly string[] };
  return decoration.includes(mark);
}
