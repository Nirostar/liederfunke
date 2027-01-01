import type { TuneObject } from 'abcjs';

/** Naturals cancel the old key where it changes. abcjs repeats them at the beginning of the next line. */
export function removeRepeatedNaturals(tune: TuneObject): void {
  for (const staff of tune.lines.flatMap((line) => line.staff ?? [])) {
    if (!staff.key?.accidentals) continue;
    const accidentals = staff.key.accidentals.filter(({ acc }) => acc !== 'natural');
    staff.key = { ...staff.key, accidentals };
  }
}
