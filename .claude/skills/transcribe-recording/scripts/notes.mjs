import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import abcjs from 'abcjs';

const wordOf = (item, verse) =>
  item.lyric?.[verse]?.syllable.replaceAll('\u00a0', ' ').trim() || '·';

/**
 * The sung notes in the order of the sheet. `id` is line.note, `at` and `length` follow the tempo of
 * the song, `beats` are quarter notes. Notes joined by ties are one note with several `parts`.
 */
export function sungNotes(abc, verse = 0) {
  const [tune] = abcjs.parseOnly(abc);
  const lines = tune.lines.filter((line) => line.staff);
  if (lines.some(({ staff }) => staff.length > 1 || staff[0].voices.length > 1))
    throw new Error('The song has more than one voice. Write a copy with the melody only.');

  const played = new Map();
  for (const event of tune.setUpAudio().tracks[0])
    if (event.cmd === 'note' && !played.has(event.startChar)) played.set(event.startChar, event);

  const notes = [];
  lines.forEach(({ staff }, index) => {
    let count = 0;
    for (const item of staff[0].voices[0]) {
      if (item.el_type !== 'note' || item.rest) continue;
      const beats = item.duration * 4;
      const event = played.get(item.startChar);
      if (!event) {
        const tied = notes.at(-1);
        if (!tied) throw new Error(`Line ${index + 1} starts with a note that is not played.`);
        tied.beats += beats;
        tied.parts.push(beats);
        continue;
      }
      notes.push({
        id: `${index + 1}.${++count}`,
        line: index + 1,
        word: wordOf(item, verse),
        pitch: event.pitch,
        at: event.start,
        length: event.duration,
        beats,
        parts: [beats],
      });
    }
  });
  return notes;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, verse = '1'] = process.argv.slice(2);
  if (!file) {
    console.error('Usage: node notes.mjs <song.abc> [<verse>]');
    process.exit(1);
  }
  console.log(JSON.stringify(sungNotes(await readFile(file, 'utf8'), Number(verse) - 1)));
}
