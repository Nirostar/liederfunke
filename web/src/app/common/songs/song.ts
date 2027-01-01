import { splitVerseLabel } from '../music/sung-words';

export interface SongFile {
  readonly id: string;
  readonly abc: string;
}

export interface ExtraVerse {
  readonly label: string;
  readonly lines: readonly string[];
}

export interface Song {
  readonly id: string;
  readonly title: string;
  readonly composer: string;
  readonly lyricist: string;
  readonly language: string;
  readonly categories: readonly string[];
  readonly firstLine: string;
  /** ABC without the texts that the app shows itself. Playback and both views share its character positions. */
  readonly music: string;
  readonly extraVerses: readonly ExtraVerse[];
  /** What the song file asks for before the first verse: a keyword, notes, or nothing. */
  readonly prelude: string;
  readonly searchText: string;
  /** Whether people see it without an account. The server decides what it sends. */
  readonly isPublic: boolean;
}

/** Comments about the pass of a repeat stay, because they refer to the next line of words. */
const LINES_OUTSIDE_THE_MUSIC = /^([A-JNORSTWZ]:|%(?! *pass:))/;

export function parseSong({ id, abc }: SongFile): Song {
  const lines = abc.split('\n');
  const field = (prefix: string) =>
    lines.filter((line) => line.startsWith(prefix)).map((line) => line.slice(prefix.length).trim());
  const title = field('T:')[0] || id;
  const composer = field('C:').join(', ');
  const lyricist = field('% words:').join(', ');
  const alignedLyrics = field('w:').map(readableLyrics);
  const extraVerses = splitVerses(field('W:'));

  return {
    id,
    title,
    composer,
    lyricist,
    language: field('% language:')[0] ?? '',
    categories: categoriesIn(field('% category:')),
    firstLine: alignedLyrics[0] ?? extraVerses[0]?.lines[0] ?? '',
    music: lines.filter((line) => !LINES_OUTSIDE_THE_MUSIC.test(line)).join('\n'),
    extraVerses,
    prelude: field('% prelude:').join(' '),
    isPublic: isPublic(field('% visibility:')),
    searchText: searchable(
      [
        title,
        composer,
        lyricist,
        ...alignedLyrics,
        ...extraVerses.flatMap((verse) => verse.lines),
      ].join(' '),
    ),
  };
}

const isPublic = (values: readonly string[]) =>
  values.length > 0 && values.every((value) => value === 'PUBLIC');

function categoriesIn(values: readonly string[]): string[] {
  return values
    .flatMap((value) => value.split(','))
    .map((name) => name.trim())
    .filter((name) => name && name !== 'NONE');
}

export function searchable(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/['’\p{Mark}]/gu, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();
}

function readableLyrics(line: string): string {
  return splitVerseLabel(line)
    .text.replace(/\\-/g, '\u2011')
    .replace(/[-_*|]/g, '')
    .replace(/[~\s]+/g, ' ')
    .trim();
}

function splitVerses(lines: readonly string[]): ExtraVerse[] {
  const verses: { label: string; lines: string[] }[] = [];
  let startsVerse = true;
  for (const line of lines) {
    const { labels, text } = splitVerseLabel(line);
    const label = labels.join(', ');
    if (!text) {
      startsVerse = true;
      continue;
    }
    if (startsVerse || label) verses.push({ label, lines: [] });
    verses.at(-1)!.lines.push(text);
    startsVerse = false;
  }
  return verses;
}
