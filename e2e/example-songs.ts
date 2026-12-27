import { readdirSync } from 'node:fs';

export const exampleSongCount = readdirSync('songs').filter((name) => name.endsWith('.abc')).length;
