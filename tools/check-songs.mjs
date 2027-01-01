import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import abcjs from 'abcjs';
import {
  FINE,
  refrainOf,
  refrainVersesOf,
  RETURN_TO_BEGINNING,
  RETURN_TO_SEGNO,
  SEGNO,
} from '../web/src/app/song-player/refrain.ts';
import { readSungTune } from '../web/src/app/common/music/sung-words.ts';
import { readSongs } from '../server/src/songs.mjs';

const PIANO = 0;
const NYLON_GUITAR = 24;
const MAX_TRANSPOSE = 6;
const SOUND_FOLDERS = {
  [PIANO]: 'acoustic_grand_piano-mp3',
  [NYLON_GUITAR]: 'acoustic_guitar_nylon-mp3',
};
const SOUNDFONT = fileURLToPath(new URL('../web/public/soundfont/', import.meta.url));
const METADATA = {
  'T:': /^T: *\S/m,
  'C:': /^C: *\S/m,
  '% words:': /^% words: *\S/m,
  '% language:': /^% language: \w\w$/m,
  '% category:': /^% category: *\S/m,
  '% visibility:': /^% visibility: *(PUBLIC|PRIVATE)$/m,
  '% prelude:': /^% prelude: *\S/m,
};
const PRELUDE_KEYWORD = /^\s*(LAST_LINE|LAST_[1-9]\d*_BARS|NONE)\s*$/;
const JUMPS = /^(segno|coda|fine|dacapo|dacoda|D\.[CS]\..*)$/;
const TEMPO = /^Q:.*\n|\[Q:[^\]]*\]/gm;
const PLAYABLE_CHORD = /^\(?[A-G]/;

const isNote = (item) => Boolean(item.pitches);
const versesBelow = (note) => note.lyric?.length ?? 0;
const warningsOf = (tune) =>
  (tune.warnings ?? []).map((warning) => warning.replace(/<[^>]*>/g, ''));

/** The first staff, which is the one that the app shows words for. */
const melodyLines = (tune) =>
  tune.lines.map((line) => line.staff?.[0].voices[0] ?? []).filter((items) => items.some(isNote));

function missingMetadata(abc) {
  return Object.entries(METADATA)
    .filter(([, pattern]) => !pattern.test(abc))
    .map(([field]) => `"${field}" is missing or not valid`);
}

/** abcjs moves the highlighting at the next bar line, but the sound at once. */
function tempoChangesWithinBars(tune) {
  let isWithinBar = false;
  return tune.lines.flatMap((line, index) =>
    (line.staff?.[0].voices[0] ?? []).flatMap((item) => {
      if (item.el_type === 'bar') isWithinBar = false;
      else if (isNote(item) || item.rest) isWithinBar = true;
      return item.el_type === 'tempo' && isWithinBar
        ? [
            `line ${index + 1}: the tempo changes within a bar. Move the change to the beginning of a bar`,
          ]
        : [];
    }),
  );
}

function incompleteBars(abc) {
  const [tune] = abcjs.parseOnly(abc.replace(TEMPO, ''));
  const { num, den } = tune.getMeterFraction();
  const bars = (tune.setUpAudio().totalDuration * den) / num;
  if (Math.abs(bars - Math.round(bars)) < 0.001) return [];
  return [`${bars.toFixed(3)} bars: the last bar and the pickup of the next verse are not whole`];
}

/** Verses that start at the refrain need no words before it. */
function missingSyllables(sung, refrain) {
  const { lines, places, verseLabels } = sung;
  const wholeVerses = verseLabels.length - (refrain ? refrainVersesOf(sung, refrain.start) : 0);
  return lines.flatMap(({ notes, words: wordsOfAll }, index) => {
    const isBeforeRefrain = refrain && notes[0].startChar < refrain.start;
    const words = isBeforeRefrain ? wordsOfAll.slice(0, wholeVerses) : wordsOfAll;
    const isShown = notes.some((note) => versesBelow(note) > 1);
    const isIncomplete = words.some((passes) =>
      passes.some(
        (lyric, pass) =>
          lyric === undefined ||
          notes.some(
            (note) =>
              isNote(note) &&
              places.get(note.startChar).passes.includes(pass) &&
              !note.lyric?.[lyric],
          ),
      ),
    );
    return isShown && isIncomplete ? [`line ${index + 1}: a verse has too few syllables`] : [];
  });
}

function unclearRepeats({ lines }) {
  return lines.flatMap(({ isUneven, isAmbiguous }, index) => [
    ...(isUneven
      ? [
          `line ${index + 1}: some verses have words for more passes than others. Write out the repeat`,
        ]
      : []),
    ...(isAmbiguous
      ? [
          `line ${index + 1}: the words could be verses or passes of the repeat. Number the verses, or write "% pass: 2" before the words of the second pass`,
        ]
      : []),
  ]);
}

function jumpsNotPlayed(tune) {
  const marks = new Set(
    tune.lines
      .flatMap((line) => line.staff?.[0].voices[0] ?? [])
      .flatMap((item) => item.decoration ?? [])
      .filter((mark) => JUMPS.test(mark)),
  );
  const needed =
    marks.has(SEGNO) || marks.has(RETURN_TO_SEGNO)
      ? [SEGNO, FINE, RETURN_TO_SEGNO]
      : [FINE, RETURN_TO_BEGINNING];
  const present = needed.filter((mark) => marks.delete(mark));
  const missing = present.length ? needed.filter((mark) => !present.includes(mark)) : [];
  return [
    ...missing.map((mark) => `"!${present[0]}!" does nothing without "!${mark}!"`),
    ...[...marks].map((mark) => `the app does not play "!${mark}!". Write the song out`),
  ];
}

/** The refrain of the app starts with the key, metre, note length and tempo of the header. */
function changesBeforeSegno(abc, refrain) {
  const body = abc
    .slice(abc.search(/^K:/m), refrain?.start ?? 0)
    .split('\n')
    .slice(1)
    .join('\n');
  return /^[KMLQ]:|\[[KMLQ]:/m.test(body) && abc.includes(`!${SEGNO}!`)
    ? [`the key, metre, note length and tempo must not change before "!${SEGNO}!"`]
    : [];
}

/** The refrain leads into the pickup of the verse when the prelude repeats its end. */
function incompleteRefrain(refrain) {
  if (!refrain) return [];
  return incompleteBars(refrain.music).map((text) => `up to "!${FINE}!": ${text}`);
}

/** A voice that joins later needs rests from the beginning, or it sounds too early. */
function voicesOfDifferentLength(tune) {
  const barsOfVoice = new Map();
  for (const line of tune.lines)
    (line.staff ?? []).forEach((staff, staffIndex) =>
      staff.voices.forEach((items, voiceIndex) => {
        const voice = `${staffIndex}/${voiceIndex}`;
        const bars = items.filter((item) => item.el_type === 'bar').length;
        barsOfVoice.set(voice, (barsOfVoice.get(voice) ?? 0) + bars);
      }),
    );
  const counts = [...barsOfVoice.values()];
  if (new Set(counts).size <= 1) return [];
  return [`the voices have ${counts.join(' and ')} bar lines. Fill the shorter one with rests`];
}

function silentChords(tune) {
  const names = tune.lines
    .flatMap((line) => line.staff ?? [])
    .flatMap((staff) => staff.voices.flat())
    .flatMap((item) => item.chord ?? [])
    .filter(({ position }) => position === 'default')
    .map(({ name }) => name.replaceAll('♯', '#').replaceAll('♭', 'b'));
  return [...new Set(names)]
    .filter((name) => !PLAYABLE_CHORD.test(name))
    .map((name) => `the chord "${name}" cannot be played. ABC uses English names, so H is B`);
}

function missingSounds(tune, sounds) {
  const { tracks } = tune.setUpAudio({
    program: PIANO,
    chordprog: NYLON_GUITAR,
    bassprog: NYLON_GUITAR,
  });
  const missing = new Set();
  for (const { instrument, pitch } of tracks.flat().filter(({ cmd }) => cmd === 'note'))
    for (let shift = -MAX_TRANSPOSE; shift <= MAX_TRANSPOSE; shift++) {
      const file = `${abcjs.synth.pitchToNoteName[pitch + shift]}.mp3`;
      if (!sounds[instrument]?.has(file))
        missing.add(`${SOUND_FOLDERS[instrument] ?? `instrument ${instrument}`}/${file}`);
    }
  return missing.size ? [`there is no sound for ${[...missing].join(', ')}`] : [];
}

/** The notes of a prelude that the song file contains, as a tune of its own. Keywords repeat notes of the song. */
function ownPrelude(abc) {
  const notes = [...abc.matchAll(/^% prelude:(.*)$/gm)].map((match) => match[1]).join(' ');
  if (!notes.trim() || PRELUDE_KEYWORD.test(notes)) return null;
  const header = /^[^]*?^K:.*$/m.exec(abc)?.[0] ?? '';
  return abcjs.parseOnly(`${header}\n${notes}\n`)[0];
}

export async function readSounds(folder = SOUNDFONT) {
  const files = Object.entries(SOUND_FOLDERS).map(async ([program, name]) => [
    program,
    new Set(await readdir(join(folder, name))),
  ]);
  return Object.fromEntries(await Promise.all(files));
}

/** Everything that would look or sound wrong in the app, in words for the person who writes the song. */
export function problemsOf(abc, sounds) {
  const metadata = missingMetadata(abc);
  const [tune] = abcjs.parseOnly(abc);
  if (!tune || melodyLines(tune).length === 0) return [...metadata, 'there are no notes'];
  const sung = readSungTune(tune, abc);
  const refrain = refrainOf(tune, abc);
  const prelude = ownPrelude(abc);
  const hasVerses = melodyLines(tune)
    .flat()
    .some((item) => versesBelow(item) > 1);
  return [
    ...metadata,
    ...warningsOf(tune),
    ...(hasVerses ? incompleteBars(abc) : []),
    ...tempoChangesWithinBars(tune),
    ...jumpsNotPlayed(tune),
    ...incompleteRefrain(refrain),
    ...changesBeforeSegno(abc, refrain),
    ...missingSyllables(sung, refrain),
    ...unclearRepeats(sung),
    ...voicesOfDifferentLength(tune),
    ...silentChords(tune),
    ...missingSounds(tune, sounds),
    ...(prelude
      ? [...warningsOf(prelude), ...missingSounds(prelude, sounds)].map(
          (text) => `prelude: ${text}`,
        )
      : []),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = resolve(process.argv[2] ?? process.env.SONGS_DIR ?? 'songs');
  const sounds = await readSounds();
  const songs = await readSongs(folder);
  let faulty = 0;
  for (const { id, abc } of songs) {
    const problems = problemsOf(abc, sounds);
    if (problems.length === 0) continue;
    faulty++;
    console.log(`${id}\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
  }
  console.log(`${songs.length} songs in ${folder}, ${faulty} with problems`);
  if (faulty > 0 || songs.length === 0) process.exitCode = 1;
}
