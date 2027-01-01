import type { TuneObject, VoiceItem } from 'abcjs';
import { abcjs } from '../common/music/abcjs';
import { refrainOf } from './refrain';
import type { Song } from '../common/songs/song';

const LAST_BARS = /^LAST_([1-9]\d*)_BARS?$/;
const FIELD_LINE = /^([MLQK]):(.*)$/;
const FIELD = /^([MLQK]):(.*)$|\[([MLQK]):([^\]]*)\]/gm;

/** The prelude as a tune of its own, or null for a song without one. */
export function preludeOf({ music, prelude }: Pick<Song, 'music' | 'prelude'>): string | null {
  const keyword = prelude.trim().toUpperCase().replace(/\s+/g, '_');
  if (keyword === 'NONE') return null;
  const tune = abcjs.parseOnly(music)[0];
  const refrain = refrainOf(tune, music);
  const lines = linesPlayedLast(refrain ? abcjs.parseOnly(refrain.music)[0] : tune);
  const lastBars = LAST_BARS.exec(keyword);
  if (lastBars) return tuneOf(music, barsOf(lines.flat()).slice(-Number(lastBars[1])).flat());
  if (keyword && keyword !== 'LAST_LINE') {
    const ownPrelude = `${fieldsBefore(music, headerEnd(music))}\n${prelude}\n`;
    if (isPlayable(ownPrelude)) return ownPrelude;
    console.warn(`The prelude "${prelude}" cannot be read, so the last line is played`);
  }
  return tuneOf(music, lines.at(-1) ?? []);
}

function isPlayable(music: string): boolean {
  const tune = abcjs.parseOnly(music)[0];
  return !tune.warnings?.length && linesPlayedLast(tune).length > 0;
}

/** The lines with notes. Where a repeat has several endings, only the last ending is included. */
function linesPlayedLast(tune: TuneObject): VoiceItem[][] {
  const lines = tune.lines.map((line) => line.staff?.[0]?.voices?.[0] ?? []);
  const endings = lines.flat().flatMap((item) => endingOf(item) ?? []);
  let endingIndex = -1;
  let isEarlierEnding = false;
  return lines
    .map((line) =>
      line.filter((item) => {
        const ending = endingOf(item);
        if (ending === undefined) return !isEarlierEnding;
        endingIndex++;
        isEarlierEnding = endings[endingIndex + 1] > ending;
        return true;
      }),
    )
    .filter((line) => line.some(isNote));
}

function endingOf(item: VoiceItem): number | undefined {
  return item.el_type === 'bar' && item.startEnding ? parseInt(item.startEnding, 10) : undefined;
}

function isNote(item: VoiceItem): boolean {
  return item.el_type === 'note';
}

function barsOf(items: readonly VoiceItem[]): VoiceItem[][] {
  const bars: VoiceItem[][] = [[]];
  for (const item of items) {
    bars.at(-1)!.push(item);
    if (item.el_type === 'bar') bars.push([]);
  }
  return bars.filter((bar) => bar.some(isNote));
}

function tuneOf(music: string, items: readonly VoiceItem[]): string | null {
  const start = items.find(isNote);
  if (!start || !('startChar' in start)) return null;
  const notes = items.map((item) => textOf(music, item)).join('');
  return `${fieldsBefore(music, start.startChar)}\n${notes}\n`;
}

function textOf(music: string, item: VoiceItem): string {
  // Repeat signs have no counterpart within the prelude.
  if (item.el_type === 'bar') return '|';
  if (!('startChar' in item) || item.startChar < 0) return '';
  const text = music.slice(item.startChar, item.endChar);
  return FIELD_LINE.test(text.trim()) ? `[${text.trim()}]` : text;
}

function headerEnd(music: string): number {
  return music.search(/^K:/m) + 1;
}

/** Meter, note length, tempo and key that apply at a position, with the key last as ABC demands. */
function fieldsBefore(music: string, position: number): string {
  const values = new Map([
    ['M', ''],
    ['L', ''],
    ['Q', ''],
    ['K', 'C'],
  ]);
  for (const match of music.matchAll(FIELD)) {
    if (match.index >= position) break;
    values.set(match[1] ?? match[3], match[2] ?? match[4]);
  }
  const fields = [...values]
    .filter(([, value]) => value)
    .map(([name, value]) => name + ':' + value);
  return ['X:1', ...fields].join('\n');
}
