import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TRANSCRIPTIONS = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

export function songId(relativePath) {
  return relativePath
    .replace(/\.abc$/i, '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[äöüß]/g, (letter) => TRANSCRIPTIONS[letter])
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-|-$/g, '');
}

/** A song that does not say so is not public, because a forgotten comment must not publish it. */
export function isPublic({ abc }) {
  const values = [...abc.matchAll(/^% visibility:(.*)$/gm)].map(([, value]) => value.trim());
  return values.length > 0 && values.every((value) => value === 'PUBLIC');
}

async function abcFiles(folder, prefix = '') {
  const entries = await readdir(join(folder, prefix), { withFileTypes: true });
  const found = await Promise.all(
    entries
      .filter((entry) => !entry.name.startsWith('.'))
      .map((entry) => {
        const path = prefix + entry.name;
        if (entry.isDirectory()) return abcFiles(folder, `${path}/`);
        return entry.isFile() && /\.abc$/i.test(entry.name) ? [path] : [];
      }),
  );
  return found.flat().sort();
}

export async function readSongs(folder) {
  const songs = new Map();
  for (const path of await abcFiles(folder)) {
    const id = songId(path);
    if (songs.has(id)) {
      console.warn(`Skipped ${path}: another file already has the address "${id}"`);
      continue;
    }
    const abc = await readFile(join(folder, path), 'utf8');
    songs.set(id, { id, abc: abc.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') });
  }
  return [...songs.values()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder = 'songs', target = 'web/public/songs.json'] = process.argv.slice(2);
  const songs = await readSongs(resolve(folder));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, JSON.stringify(songs));
  console.log(`${songs.length} songs written to ${target}`);
}
