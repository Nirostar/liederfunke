import { resolve } from 'node:path';
import { openAccounts } from './accounts.mjs';
import { DataFolderError } from './data-folder.mjs';
import { publicUrlOrDefault } from './public-url.mjs';

/** For administrators who are locked out. Whoever can run this on the server owns the songbook anyway. */
async function showLink(name) {
  const accounts = await openAccounts({
    dataFolder: resolve(process.env.DATA_DIR ?? 'data'),
    publicUrl: publicUrlOrDefault(process.env.PUBLIC_URL, process.env.PORT),
  });
  try {
    if (!accounts.hasAccounts())
      return `There is no account yet. Create the first one: ${accounts.links.forFirstAccount()}`;
    const candidates = accounts.list().filter(({ isBlocked }) => !isBlocked);
    const administrators = candidates.filter(({ isAdministrator }) => isAdministrator);
    const wanted = name?.normalize('NFKC').trim().toLowerCase();
    const found = wanted
      ? candidates.find((account) => account.name.toLowerCase() === wanted)
      : administrators.length === 1 && administrators[0];
    if (found)
      return `New password for ${found.name}, valid for one day: ${accounts.linkForNewPassword(found.id)}`;
    process.exitCode = 1;
    const names = administrators.map((account) => account.name).join(', ');
    return `Name the person, for example one of the administrators: ${names}`;
  } finally {
    accounts.close();
  }
}

try {
  console.log(await showLink(process.argv[2]));
} catch (error) {
  if (!(error instanceof DataFolderError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
