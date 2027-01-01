import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const WAIT_FOR_OTHER_PROCESSES = 5000;
const OWNER_ONLY = { mode: 0o600 };

export class DataFolderError extends Error {}

export const databaseIn = (folder) => join(folder, 'accounts.sqlite');

export async function prepareDataFolder(folder) {
  const probe = join(folder, '.write-test');
  try {
    await mkdir(folder, { recursive: true });
    await writeFile(probe, '');
    await rm(probe);
  } catch (error) {
    throw new DataFolderError(
      [
        `The data folder ${folder} cannot be written to (${error.code}). It keeps the accounts, so the songbook does not start without it.`,
        'On a server that was installed before there were accounts, run install.sh again in the folder of the songbook. It creates the data folder.',
        'If Docker has created the folder "data" there, correct its owner: sudo chown 1000:1000 data',
      ].join('\n'),
    );
  }
}

/** The secret signs the cookies. Without it, everybody has to sign in again. */
export async function readOrCreateSecret(folder) {
  const file = join(folder, 'secret');
  if (!existsSync(file))
    await writeFile(file, randomBytes(32).toString('base64url'), { ...OWNER_ONLY, flag: 'wx' });
  return (await readFile(file, 'utf8')).trim();
}

export async function openDatabase(folder) {
  const file = databaseIn(folder);
  if (!existsSync(file)) await writeFile(file, '', { ...OWNER_ONLY, flag: 'wx' });
  return new DatabaseSync(file, { timeout: WAIT_FOR_OTHER_PROCESSES });
}

/** Keeps the database as it was before a new version changes it. */
export async function backUpDatabase(database, folder) {
  const copy = join(folder, 'accounts-before-last-change.sqlite');
  await rm(copy, { force: true });
  await writeFile(copy, '', OWNER_ONLY);
  database.prepare('VACUUM INTO ?').run(copy);
}
