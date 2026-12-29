import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('../src/app/', import.meta.url));
const SPECS = fileURLToPath(new URL('../openspec/specs/', import.meta.url));
const IMPORT = /(?:from |import\()'(\.[^']+)'/g;
/** What a component may inject to handle its own element. */
const OWN_ELEMENT = /inject(?:<[^(]*>)?\((?:ElementRef|DestroyRef)\)/g;

const areaOf = (path) => (path.includes('/') ? path.split('/')[0] : 'app');
const isDumb = (path) => dirname(path).split(/[\\/]/).at(-1) === 'ui';

const paths = (await readdir(APP, { recursive: true }))
  .map((path) => path.replaceAll('\\', '/'))
  .filter((path) => path.endsWith('.ts'));
const files = await Promise.all(
  paths.map(async (path) => {
    const text = await readFile(APP + path, 'utf8');
    const imports = [...text.matchAll(IMPORT)].map(([, to]) => posix.join(posix.dirname(path), to));
    return { path, text, imports };
  }),
);

const specs = await readdir(SPECS);
const slices = [...new Set(paths.map(areaOf))].filter(
  (area) => !['app', 'common', 'pages'].includes(area),
);

function mayImport(from, to) {
  if (from === 'app') return true;
  if (from === 'pages') return to !== 'app';
  return to === from || to === 'common';
}

test('every slice is named after a spec', () => {
  assert.ok(slices.length > 0);
  assert.deepEqual(
    slices.filter((slice) => !specs.includes(slice)),
    [],
  );
});

test('slices import only themselves and common, and only pages combine them', () => {
  const forbidden = files.flatMap(({ path, imports }) =>
    imports
      .filter((target) => !mayImport(areaOf(path), areaOf(target)))
      .map((target) => `${path} -> ${target}`),
  );
  assert.deepEqual(forbidden, []);
});

test('components in ui folders get everything through inputs', () => {
  const smart = files
    .filter(({ path }) => isDumb(path))
    .filter(({ text }) => /\binject(?:<[^(]*>)?\(/.test(text.replace(OWN_ELEMENT, '')))
    .map(({ path }) => path);
  assert.deepEqual(smart, []);
});
