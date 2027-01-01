import type { TuneObject, VoiceItem, VoiceItemKey } from 'abcjs';

/** Breaks lines with more bars than allowed into lines of similar length. Every line break of the song stays. */
export function splitPhrases(tune: TuneObject, maxBars: number): void {
  tune.lines = tune.lines.flatMap((line) => {
    const staff = line.staff?.[0];
    const voice = staff?.voices?.[0];
    // Several voices would have to break at the same place, which lead sheets never need.
    if (!staff || !voice || line.staff!.length > 1 || staff.voices!.length > 1) return [line];
    const bars = barsOf(voice);
    const parts = Math.ceil(bars.length / maxBars);
    if (parts <= 1) return [line];
    return Array.from({ length: parts }, (_, part) => {
      const first = Math.round((part * bars.length) / parts);
      const end = Math.round(((part + 1) * bars.length) / parts);
      const voices = [withWholeEndings(bars, first, end)];
      const partOfStaff = { ...staff, voices };
      if (part > 0) delete partOfStaff.meter;
      const newKey = bars.slice(0, first).flat().findLast(isKey);
      if (newKey) partOfStaff.key = newKey;
      return { ...line, staff: [partOfStaff] };
    });
  });
}

function isKey(item: VoiceItem): item is VoiceItemKey {
  return item.el_type === 'key';
}

/** The bar line that opens a first or second ending also closes the bar before, so a break there needs it twice. */
function withWholeEndings(bars: VoiceItem[][], first: number, end: number): VoiceItem[] {
  const items = bars.slice(first, end).flat();
  const closing = items.at(-1);
  if (end < bars.length && closing?.el_type === 'bar' && closing.startEnding) {
    const { startEnding: _, ...barWithoutEnding } = closing;
    items[items.length - 1] = barWithoutEnding;
  }
  const opening = bars[first - 1]?.at(-1);
  if (opening?.el_type === 'bar' && opening.startEnding) {
    const { startEnding, startChar, endChar, decoration } = opening;
    items.unshift({
      el_type: 'bar',
      type: 'bar_invisible',
      startEnding,
      startChar,
      endChar,
      decoration,
    });
  }
  return items;
}

export function longestLineInBars(tune: TuneObject): number {
  return Math.max(
    1,
    ...tune.lines.map((line) => barsOf(line.staff?.[0]?.voices?.[0] ?? []).length),
  );
}

function barsOf(voice: readonly VoiceItem[]): VoiceItem[][] {
  const bars: VoiceItem[][] = [];
  let current: VoiceItem[] = [];
  for (const item of voice) {
    current.push(item);
    if (item.el_type === 'bar' && current.some(({ el_type }) => el_type === 'note')) {
      bars.push(current);
      current = [];
    }
  }
  if (current.some(({ el_type }) => el_type === 'note')) bars.push(current);
  else bars.at(-1)?.push(...current);
  return bars;
}
