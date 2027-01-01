// The song check in `tools/` runs this file directly with Node, so it may import only types.
import type { ChordProperties, TuneObject, VoiceItem, VoiceItemNote } from 'abcjs';

/** The type definitions of abcjs leave out the texts of a note. */
export type SungNote = VoiceItemNote & {
  readonly chord?: readonly ChordProperties[];
  readonly lyric?: readonly { syllable: string; readonly divider: string }[];
};

/** Where a note stands among the repeats of a tune. */
export interface NotePlace {
  /** Sections are divided by repeat signs. */
  readonly section: number;
  /** The passes of the section in which the note is played, starting with 0. */
  readonly passes: readonly number[];
}

export interface SungLine {
  readonly notes: readonly SungNote[];
  /** How often the most repeated note of the line is played. */
  readonly passCount: number;
  /** Which of the words below the notes belong to each pass of each verse. */
  readonly words: readonly (readonly (number | undefined)[])[];
  /** Whether some verses have words for more passes than others. */
  readonly isUneven: boolean;
  /** Whether the words could belong to verses as well as to passes. */
  readonly isAmbiguous: boolean;
}

export interface SungTune {
  readonly lines: readonly SungLine[];
  /** Places by the position of the note in the ABC text. */
  readonly places: ReadonlyMap<number, NotePlace>;
  /** The number of each verse, or an empty text for a song without verses. */
  readonly verseLabels: readonly string[];
}

const PASS_COMMENT = /^% *pass: *([1-9]\d*)\s*$/;
const VERSE_LABEL = /^\s*(\d+)(?:\\?[-\u2011](\d+))?\.[\s~]*/;

export function splitVerseLabel(text: string): { labels: readonly string[]; text: string } {
  const match = VERSE_LABEL.exec(text);
  if (!match) return { labels: [], text };
  const first = Number(match[1]);
  const last = Math.max(first, Number(match[2] ?? first));
  const labels = Array.from({ length: last - first + 1 }, (_, index) => `${first + index}`);
  return { labels, text: text.slice(match[0].length) };
}

export function notesOf(voice: readonly VoiceItem[]): SungNote[] {
  return voice.filter((item): item is SungNote => item.el_type === 'note');
}

/** Reads the words of a tune. The ABC text is needed for comments, which abcjs leaves out. */
export function readSungTune(tune: TuneObject, abc: string): SungTune {
  const places = notePlacesOf(tune);
  const lines = voicesOf(tune)
    .map(notesOf)
    .filter((notes) => notes.length)
    .map((notes) => ({
      notes,
      passCount: 1 + Math.max(...notes.flatMap((note) => places.get(note.startChar)!.passes)),
      texts: textsBelow(notes, abc),
    }));
  const verses = versesOf(lines);
  return {
    places,
    verseLabels: verses,
    lines: lines.map((line) => {
      const { notes, passCount, texts } = line;
      const perVerse = verses.map((verse, index) => wordsOfVerse(line, verse, index, verses));
      const counts = perVerse.map((words) => Object.keys(words).length).filter(Boolean);
      return {
        notes,
        passCount,
        words: perVerse.map((words) =>
          Array.from({ length: passCount }, (_, pass) => words[pass] ?? words.findLast(isDefined)),
        ),
        isUneven: new Set(counts).size > 1,
        isAmbiguous:
          passCount > 1 &&
          verses.length > 1 &&
          texts.length > 1 &&
          texts.length !== verses.length * passCount &&
          !isExplicit(line),
      };
    }),
  };
}

export function notePlacesOf(tune: TuneObject): Map<number, NotePlace> {
  return placesOf(voicesOf(tune).flat());
}

function voicesOf(tune: TuneObject): VoiceItem[][] {
  return tune.lines.map((line) => line.staff?.[0]?.voices?.[0] ?? []);
}

/** One `w:` line. */
interface Text {
  /** The verses that its number names. */
  readonly verses: readonly string[];
  /** The pass that a comment before the line names, starting with 0. */
  readonly pass?: number;
}

interface LineWithTexts {
  readonly notes: readonly SungNote[];
  readonly passCount: number;
  readonly texts: readonly Text[];
}

function textsBelow(notes: readonly SungNote[], abc: string): Text[] {
  const count = Math.max(0, ...notes.map((note) => note.lyric?.length ?? 0));
  const passes = passesInComments(abc, notes.at(-1)!.startChar);
  return Array.from({ length: count }, (_, index) => ({
    verses:
      notes
        .map((note) => splitVerseLabel(note.lyric?.[index]?.syllable ?? '').labels)
        .find((labels) => labels.length) ?? [],
    pass: passes[index],
  }));
}

/** The passes that comments name for the `w:` lines below a note. */
function passesInComments(abc: string, position: number): (number | undefined)[] {
  const passes: (number | undefined)[] = [];
  let next: number | undefined;
  for (const line of abc.slice(position).split('\n').slice(1)) {
    if (line.startsWith('w:')) {
      passes.push(next);
      next = undefined;
    } else if (line.startsWith('%')) {
      const comment = PASS_COMMENT.exec(line);
      if (comment) next = Number(comment[1]) - 1;
    } else break;
  }
  return passes;
}

function versesOf(lines: readonly LineWithTexts[]): string[] {
  const named = [...new Set(lines.flatMap(({ texts }) => texts.flatMap((text) => text.verses)))];
  const count = Math.max(1, named.length, ...lines.map(verseCountOf));
  if (count === 1) return [named[0] ?? ''];
  return Array.from({ length: count }, (_, index) => named[index] ?? `${index + 1}`);
}

function verseCountOf(line: LineWithTexts): number {
  const { texts, passCount } = line;
  if (hasPassComment(line)) return texts.filter(({ pass }) => !pass).length;
  if (isExplicit(line)) return 1;
  return texts.length % passCount ? texts.length : texts.length / passCount;
}

function hasPassComment({ texts }: LineWithTexts): boolean {
  return texts.some(({ pass }) => pass !== undefined);
}

/** Whether numbers or comments say to which verse and pass the words belong. */
function isExplicit(line: LineWithTexts): boolean {
  const { texts, passCount } = line;
  const isNumbered = texts.length > 1 && texts[0].verses.length > 0;
  return (
    hasPassComment(line) ||
    texts.some(({ verses }) => verses.length > 1) ||
    (passCount > 1 && isNumbered)
  );
}

/** The words of a verse by pass. A single one belongs to all passes. */
function wordsOfVerse(
  line: LineWithTexts,
  verse: string,
  verseIndex: number,
  verses: readonly string[],
): (number | undefined)[] {
  const { texts, passCount } = line;
  const count = texts.length;
  if (isExplicit(line)) return explicitWords(line, verse, verses);
  if (count <= 1) return count ? [0] : [];
  if (passCount === 1 || count === verses.length) return verseIndex < count ? [verseIndex] : [];
  const first = count > passCount ? verseIndex * passCount : 0;
  return Array.from({ length: passCount }, (_, pass) => first + pass).filter(
    (index) => index < count,
  );
}

function explicitWords(
  line: LineWithTexts,
  verse: string,
  verses: readonly string[],
): (number | undefined)[] {
  const { texts } = line;
  const usesComments = hasPassComment(line);
  const belongsToAll = usesComments && verseCountOf(line) === 1 && !texts[0].verses.length;
  const words: (number | undefined)[] = [];
  let current: readonly string[] = belongsToAll ? verses : [];
  let versesWithoutNumber = 0;
  texts.forEach((text, index) => {
    if (text.verses.length) current = text.verses;
    else if (usesComments && !belongsToAll && !text.pass)
      current = [verses[versesWithoutNumber] ?? ''];
    if (!text.pass) versesWithoutNumber++;
    if (current.includes(verse)) words[text.pass ?? (usesComments ? 0 : words.length)] = index;
  });
  return words;
}

function isDefined(index: number | undefined): index is number {
  return index !== undefined;
}

function placesOf(items: readonly VoiceItem[]): Map<number, NotePlace> {
  const places = new Map<number, NotePlace>();
  let section: { start: number; ending: number[] }[] = [];
  let ending: number[] = [];
  let sectionIndex = 0;
  let wasRepeated = false;

  const finishSection = () => {
    const passCount = Math.max(wasRepeated ? 2 : 1, ...section.flatMap((note) => note.ending));
    const allPasses = Array.from({ length: passCount }, (_, pass) => pass);
    for (const note of section) {
      const passes = note.ending.length ? note.ending.map((number) => number - 1) : allPasses;
      places.set(note.start, { section: sectionIndex, passes });
    }
    if (section.length) sectionIndex++;
    section = [];
    ending = [];
    wasRepeated = false;
  };

  for (const [index, item] of items.entries()) {
    if (item.el_type === 'note') section.push({ start: item.startChar, ending });
    if (item.el_type !== 'bar') continue;
    const repeatsBefore = item.type === 'bar_right_repeat' || item.type === 'bar_dbl_repeat';
    const repeatsAfter = item.type === 'bar_left_repeat' || item.type === 'bar_dbl_repeat';
    const startsEnding = Boolean(item.startEnding) || isBeforeEnding(items, index);
    const endsLastEnding = Boolean(item.endEnding) && !startsEnding && ending.length > 0;
    if (repeatsBefore) wasRepeated = true;
    if (repeatsAfter || (!startsEnding && (repeatsBefore || (endsLastEnding && wasRepeated))))
      finishSection();
    if (item.startEnding) ending = endingNumbers(item.startEnding);
    else if (item.endEnding) ending = [];
  }
  finishSection();
  return places;
}

/** Whether the next ending starts with a bar line of its own, as it does on a new line. */
function isBeforeEnding(items: readonly VoiceItem[], index: number): boolean {
  const next = items
    .slice(index + 1)
    .find(({ el_type }) => el_type === 'note' || el_type === 'bar');
  return next?.el_type === 'bar' && Boolean(next.startEnding);
}

/** Numbers such as `1`, `1,3` or `1-3`. Other names stand for the first ending. */
function endingNumbers(name: string): number[] {
  const numbers = name.split(',').flatMap((part) => {
    const [first, last = first] = part.split('-').map((text) => parseInt(text, 10));
    return first > 0 && last >= first
      ? Array.from({ length: last - first + 1 }, (_, index) => first + index)
      : [];
  });
  return numbers.length ? numbers : [1];
}
