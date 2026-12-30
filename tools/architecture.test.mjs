import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { test } from 'node:test';

const SHARED_FOLDERS = ['common', 'pages'];

const foldersIn = async (path) =>
  (await readdir(new URL(path, import.meta.url), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);

test('every slice of the app is named after a spec', async () => {
  const specs = await foldersIn('../openspec/specs/');
  const slices = (await foldersIn('../web/src/app/')).filter(
    (name) => !SHARED_FOLDERS.includes(name),
  );
  assert.ok(slices.length > 0);
  assert.deepEqual(
    slices.filter((slice) => !specs.includes(slice)),
    [],
  );
});
