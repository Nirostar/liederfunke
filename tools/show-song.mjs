import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import abcjs from 'abcjs';

const SHEET_WIDTH = 1100;

const beatsOf = (items, unit) =>
  Number(items.reduce((sum, { duration }) => sum + duration * unit, 0).toFixed(3));

function describeNote(item, unit) {
  const pitches = item.rest ? 'rest' : item.pitches.map(({ name }) => name).join('+');
  const chord = (item.chord ?? []).map(({ name }) => `"${name.replaceAll('\n', ' ')}"`).join('');
  const words = (item.lyric ?? [])
    .map(({ syllable }) => syllable.replaceAll('\u00a0', ' ').trim() || '·')
    .join(' / ');
  return `    ${chord.padEnd(8)}${pitches.padEnd(7)}${String(beatsOf([item], unit)).padEnd(7)}${words}`;
}

/** What the program understood: every bar with its length, and every note with its chord and syllables. */
export function describeSong(abc) {
  const [tune] = abcjs.parseOnly(abc);
  const { num, den } = tune.getMeterFraction();
  const text = (tune.warnings ?? []).map((warning) => `! ${warning.replace(/<[^>]*>/g, '')}`);
  const staffLines = tune.lines.filter((line) => line.staff);
  const accidentals = (staffLines[0]?.staff[0].key.accidentals ?? [])
    .map(({ acc, note }) => `${note.toUpperCase()} ${acc}`)
    .join(', ');
  text.push(`Metre ${num}/${den}, lengths in 1/${den}. Key signature: ${accidentals || 'none'}`);
  let bar = 1;
  staffLines.forEach((line, lineIndex) => {
    line.staff.forEach((staff, staffIndex) =>
      staff.voices.forEach((items, voiceIndex) => {
        const isMelody = staffIndex + voiceIndex === 0;
        text.push(
          `Line ${lineIndex + 1}${isMelody ? '' : `, voice ${staffIndex + voiceIndex + 1}`}`,
        );
        let notes = [];
        const closeBar = (sign) => {
          if (notes.length) {
            const beats = beatsOf(notes, den);
            const remark = beats === num ? '' : `  <- not ${num}`;
            text.push(`  ${isMelody ? `Bar ${bar++}` : 'Bar'}: ${beats}${remark}  ${sign}`);
            text.push(...notes.map((item) => describeNote(item, den)));
          }
          notes = [];
        };
        for (const item of items)
          if (item.el_type === 'note') notes.push(item);
          else if (item.el_type === 'bar') closeBar(item.type.replace('bar_', ''));
        closeBar('continues on the next line');
      }),
    );
  });
  return text.join('\n');
}

async function drawSong(abc, picture) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    const page = await browser.newPage({
      viewport: { width: SHEET_WIDTH + 40, height: 800 },
      deviceScaleFactor: 1.5,
    });
    await page.setContent('<body style="background: white"><div id="sheet"></div></body>');
    await page.addScriptTag({
      path: createRequire(import.meta.url).resolve('abcjs/dist/abcjs-basic-min.js'),
    });
    await page.evaluate(
      ([text, staffwidth]) => globalThis.ABCJS.renderAbc('sheet', text, { staffwidth }),
      [abc, SHEET_WIDTH - 60],
    );
    await page.screenshot({ path: picture, fullPage: true });
  } finally {
    await browser.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, picture] = process.argv.slice(2);
  if (!file) {
    console.error('Usage: npm run show-song -- <song.abc> [<picture.png>]');
    process.exit(1);
  }
  const abc = await readFile(file, 'utf8');
  console.log(describeSong(abc));
  if (picture) await drawSong(abc, picture);
}
