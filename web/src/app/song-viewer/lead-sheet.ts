import type { TuneObject } from 'abcjs';
import {
  NotePlace,
  readSungTune,
  splitVerseLabel,
  SungLine,
  SungNote,
  SungTune,
} from '../common/music/sung-words';

export interface Syllable extends NotePlace {
  readonly text: string;
  readonly chord: string;
  /** Position of the note in the ABC text, which is how playback refers to it. */
  readonly start: number;
}

export type Word = readonly Syllable[];

export interface Verse {
  readonly label: string;
  readonly lines: readonly (readonly Word[])[];
  /** Whether this is the refrain that is sung again after the last verse. */
  readonly isRefrain?: boolean;
}

/** Notes of one line that are shown together. */
interface Row {
  readonly line: SungLine;
  readonly notes: (NotePlace & { readonly note: SungNote; readonly lyric: number | undefined })[];
}

export function versesOf(tune: TuneObject, music: string): Verse[] {
  const sung = readSungTune(tune, music);
  return sung.verseLabels.map((label, verse) => ({
    label,
    lines: rowsOf(sung, verse).map(wordsOf),
  }));
}

/** The part of a verse between two positions in the ABC text. */
export function refrainIn(verse: Verse, { start, end }: { start: number; end: number }): Verse {
  const lines = verse.lines
    .map((line) =>
      line
        .map((word) => word.filter((syllable) => syllable.start >= start && syllable.start < end))
        .filter((word) => word.length),
    )
    .filter((line) => line.length);
  return { ...verse, lines };
}

/** The lines in the order in which they are sung. A repeat with the same words appears only once. */
function rowsOf({ lines, places }: SungTune, verse: number): Row[] {
  const sections: { line: SungLine; note: SungNote; place: NotePlace }[][] = [];
  for (const line of lines)
    for (const note of line.notes) {
      const place = places.get(note.startChar)!;
      (sections[place.section] ??= []).push({ line, note, place });
    }

  const rows: Row[] = [];
  for (const section of sections) {
    const hasOtherWords = section.some(({ line, place }) =>
      place.passes.some((pass) => line.words[verse][pass] !== line.words[verse][0]),
    );
    const passes = [...new Set(section.flatMap(({ place }) => place.passes))].sort();
    for (const pass of hasOtherWords ? passes : [0]) {
      let startsPass = pass > 0;
      for (const { line, note, place } of section) {
        if (hasOtherWords && !place.passes.includes(pass)) continue;
        const shown = {
          note,
          lyric: line.words[verse][pass],
          section: place.section,
          passes: hasOtherWords ? [pass] : place.passes,
        };
        const row = rows.at(-1);
        if (row?.line === line && !startsPass) row.notes.push(shown);
        else rows.push({ line, notes: [shown] });
        startsPass = false;
      }
    }
  }
  return rows;
}

function wordsOf({ notes }: Row): Word[] {
  const words: Syllable[][] = [];
  let wordContinues = false;

  for (const { note, lyric, section, passes } of notes) {
    const sung = lyric === undefined ? undefined : note.lyric?.[lyric];
    const chord =
      note.chord
        ?.filter((symbol) => symbol.position === 'default')
        .map((symbol) => symbol.name)
        .join(' ') ?? '';
    const syllableText = splitVerseLabel(sung?.syllable ?? '').text;
    const text = syllableText.trim() && syllableText;
    if (!text && !chord) {
      // A held note still belongs to the syllable before it, so playback keeps that syllable highlighted.
      continue;
    }
    const syllable = { text, chord, start: note.startChar, section, passes };
    const startsWord = text ? !wordContinues : !words.length;
    if (startsWord) words.push([syllable]);
    else words.at(-1)!.push(syllable);
    if (text) wordContinues = sung?.divider === '-';
  }
  return words;
}

export function keyOf(tune: TuneObject): { note: string; minor: boolean } {
  const key = tune.lines.find((line) => line.staff)?.staff?.[0].key;
  const accidental = { '#': '♯', b: '♭' }[key?.acc as string] ?? '';
  return { note: `${key?.root ?? ''}${accidental}`, minor: key?.mode === 'm' };
}
