import type { ChordProperties, TuneObject, VoiceItem, VoiceItemNote } from 'abcjs';
import { splitVerseLabel } from './song';

export interface Syllable {
  readonly text: string;
  readonly chord: string;
  /** Position of the note in the ABC text, which is how playback refers to it. */
  readonly start: number;
}

export type Word = readonly Syllable[];

export interface Verse {
  readonly label: string;
  readonly lines: readonly (readonly Word[])[];
}

/** The type definitions of abcjs leave out the texts of a note. */
type SungNote = VoiceItemNote & {
  readonly chord?: readonly ChordProperties[];
  readonly lyric?: readonly { readonly syllable: string; readonly divider: string }[];
};

export function versesOf(tune: TuneObject): Verse[] {
  const lines = noteLines(tune);
  const verseCount = verseCountOf(lines);

  return Array.from({ length: verseCount }, (_, verse) => {
    let label = '';
    const wordLines = lines.map((notes) => {
      const line = wordsOf(notes, lyricIndex(notes, verse));
      label ||= line.label;
      return line.words;
    });
    return { label: label || (verseCount > 1 ? `${verse + 1}` : ''), lines: wordLines };
  });
}

/** For every note, which of the lyrics below it belongs to each verse. */
export function lyricIndexes(tune: TuneObject): Map<number, readonly number[]> {
  const lines = noteLines(tune);
  const verses = Array.from({ length: verseCountOf(lines) }, (_, verse) => verse);
  return new Map(
    lines.flatMap((notes) => {
      const indexes = verses.map((verse) => lyricIndex(notes, verse));
      return notes.map((note) => [note.startChar, indexes] as const);
    }),
  );
}

function noteLines(tune: TuneObject): SungNote[][] {
  return tune.lines
    .map((line) => notesOf(line.staff?.[0]?.voices?.[0] ?? []))
    .filter((line) => line.length);
}

function verseCountOf(lines: readonly SungNote[][]): number {
  return Math.max(1, ...lines.map(lyricCount));
}

/** A line with the words of only one verse belongs to all verses. */
function lyricIndex(notes: readonly SungNote[], verse: number): number {
  return lyricCount(notes) === 1 ? 0 : verse;
}

function notesOf(voice: readonly VoiceItem[]): SungNote[] {
  return voice.filter((item): item is SungNote => item.el_type === 'note');
}

function lyricCount(notes: readonly SungNote[]): number {
  return Math.max(0, ...notes.map((note) => note.lyric?.length ?? 0));
}

function wordsOf(notes: readonly SungNote[], lyric: number): { label: string; words: Word[] } {
  const words: Syllable[][] = [];
  let label = '';
  let wordContinues = false;

  for (const note of notes) {
    const sung = note.lyric?.[lyric];
    const chord =
      note.chord
        ?.filter((symbol) => symbol.position === 'default')
        .map((symbol) => symbol.name)
        .join(' ') ?? '';
    const { label: foundLabel, text } = splitVerseLabel(sung?.syllable ?? '');
    label ||= foundLabel;
    if (!text && !chord) {
      // A held note still belongs to the syllable before it, so playback keeps that syllable highlighted.
      continue;
    }
    const syllable = { text, chord, start: note.startChar };
    const startsWord = text ? !wordContinues : !words.length;
    if (startsWord) words.push([syllable]);
    else words.at(-1)!.push(syllable);
    if (text) wordContinues = sung?.divider === '-';
  }
  return { label, words };
}

export function keyOf(tune: TuneObject): { note: string; minor: boolean } {
  const key = tune.lines.find((line) => line.staff)?.staff?.[0].key;
  const accidental = { '#': '♯', b: '♭' }[key?.acc as string] ?? '';
  return { note: `${key?.root ?? ''}${accidental}`, minor: key?.mode === 'm' };
}
