import { readdirSync } from 'node:fs';

export const exampleSongs = readdirSync('songs')
  .filter((name) => name.endsWith('.abc'))
  .map((name) => name.replace('.abc', ''));
export const exampleSongCount = exampleSongs.length;
