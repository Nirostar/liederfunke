import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { test } from 'node:test';

const SHARED_FOLDERS = ['common', 'pages'];

const foldersIn = async (path) =>
  (await readdir(new URL(path, import.meta.url), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);

/** A change that is not archived yet brings specs that are not in the main folder. */
async function specsInProgress() {
  const changes = (await foldersIn('../openspec/changes/')).filter((name) => name !== 'archive');
  const specs = changes.map((change) => foldersIn(`../openspec/changes/${change}/specs/`));
  return (await Promise.all(specs)).flat();
}

test('every slice of the app is named after a spec', async () => {
  const specs = [...(await foldersIn('../openspec/specs/')), ...(await specsInProgress())];
  const slices = (await foldersIn('../web/src/app/')).filter(
    (name) => !SHARED_FOLDERS.includes(name),
  );
  assert.ok(slices.length > 0);
  assert.deepEqual(
    slices.filter((slice) => !specs.includes(slice)),
    [],
  );
});
