import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openAccounts, readTrustedProxies } from '../src/accounts.mjs';
import { DataFolderError } from '../src/data-folder.mjs';
import { adviceAbout } from '../src/public-url.mjs';
import { Device, PASSWORD, startSongbook } from './songbook.mjs';

const DAY = 24 * 60 * 60 * 1000;
const SERVER = fileURLToPath(new URL('../src/server.mjs', import.meta.url));
const NEW_PASSWORD = fileURLToPath(new URL('../src/new-password.mjs', import.meta.url));

let songbook;
beforeEach(async () => (songbook = await startSongbook()));
afterEach(() => songbook.stop());

const run = (script, args, env) =>
  new Promise((done) => {
    execFile(
      process.execPath,
      [script, ...args],
      { env: { ...process.env, ...env }, timeout: 20_000 },
      (error, output, errors) => done({ code: error?.code ?? 0, output, errors }),
    );
  });

const idOf = async (administrator, name) =>
  (await administrator.accounts()).find((account) => account.name === name).id;

test('creates the first administrator with a link that works once', async () => {
  const link = songbook.accounts.links.forFirstAccount();
  const ada = songbook.device();
  assert.equal((await ada.use(link, 'Ada')).status, 200);
  assert.deepEqual(await ada.person(), { name: 'Ada', isAdministrator: true });
  assert.equal((await songbook.device().use(link, 'Eve')).error, 'LINK_NOT_VALID');
  assert.equal(songbook.accounts.hasAccounts(), true);
});

test('replaces the first link when the server starts again', async () => {
  const outdated = songbook.accounts.links.forFirstAccount();
  const current = songbook.accounts.links.forFirstAccount();
  assert.equal((await songbook.device().use(outdated, 'Ada')).error, 'LINK_NOT_VALID');
  assert.equal((await songbook.device().use(current, 'Ada')).status, 200);
});

test('invites people who then see all songs but are no administrators', async () => {
  const ada = await songbook.administrator();
  const { link } = await ada.post('/api/invitations');
  assert.match(link, new RegExp(`^${songbook.address}link#[\\w-]{32}$`));
  const secret = new URL(link).hash.slice(1);
  const ben = songbook.device();
  assert.deepEqual(await ben.post('/api/link', { secret }), {
    status: 200,
    type: 'invitation',
    name: null,
  });
  assert.equal((await ben.use(link, 'Jürgen B.')).status, 200);
  assert.deepEqual(await ben.person(), { name: 'Jürgen B.', isAdministrator: false });
  assert.deepEqual(await ben.songs(), ['forgotten', 'open', 'secret']);
  assert.equal((await songbook.device().post('/api/link', { secret })).error, 'LINK_NOT_VALID');
});

test('keeps an invitation usable after a name or password that is not possible', async () => {
  const ada = await songbook.administrator();
  const { link } = await ada.post('/api/invitations');
  const ben = songbook.device();
  assert.equal((await ben.use(link, 'ADA')).error, 'NAME_TAKEN');
  assert.equal((await ben.use(link, 'B')).error, 'NAME_NOT_VALID');
  assert.equal((await ben.use(link, '<b>')).error, 'NAME_NOT_VALID');
  assert.equal((await ben.use(link, undefined)).error, 'NAME_NOT_VALID');
  assert.equal((await ben.use(link, 'Ben', 'short')).error, 'PASSWORD_TOO_SHORT');
  assert.equal((await ben.use(link, 'Ben', 'x'.repeat(129))).error, 'PASSWORD_TOO_LONG');
  assert.equal(await ben.person(), null);
  assert.equal((await ben.use(link, 'Ben')).status, 200);
});

test('creates only one account when an invitation is used twice at the same time', async () => {
  const ada = await songbook.administrator();
  const { link } = await ada.post('/api/invitations');
  const answers = await Promise.all(
    ['Ben', 'Cleo', 'Dora'].map((name) => songbook.device().use(link, name)),
  );
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 404, 404]);
  assert.equal((await ada.accounts()).length, 2);
});

test('ends invitations after 7 days and links for new passwords after one', async () => {
  let time = Date.now();
  const accounts = await openAccounts({
    dataFolder: join(songbook.root, 'other-data'),
    publicUrl: songbook.address,
    now: () => time,
  });
  const secretOf = (link) => new URL(link).hash.slice(1);
  const first = secretOf(accounts.links.forFirstAccount());
  time += 1000 * DAY;
  await accounts.useLink(first, { name: 'Ada', password: PASSWORD });
  const [{ id }] = accounts.list();
  const invitation = secretOf(accounts.links.forInvitation(id));
  const password = secretOf(accounts.linkForNewPassword(id));
  time += DAY - 1;
  assert.equal(accounts.describeLink(password).name, 'Ada');
  time += 1;
  assert.throws(() => accounts.describeLink(password), /LINK_NOT_VALID/);
  time += 6 * DAY - 1;
  assert.equal(accounts.describeLink(invitation).type, 'invitation');
  time += 1;
  await assert.rejects(
    accounts.useLink(invitation, { name: 'Ben', password: PASSWORD }),
    /LINK_NOT_VALID/,
  );
  accounts.close();
});

test('refuses accounts without an invitation, also when Better Auth is asked directly', async () => {
  const stranger = songbook.device();
  const body = { name: 'Eve', username: 'eve', email: 'eve@example.org', password: PASSWORD };
  for (const path of ['/api/auth/sign-up/email', '/api/auth/sign-in/username', '/api/sign-up'])
    assert.equal((await stranger.fetch(path, { body })).status, 404, path);
  assert.equal((await stranger.use(`${songbook.address}link#guess`, 'Eve')).status, 404);
  assert.equal(songbook.accounts.hasAccounts(), false);
});

test('signs in regardless of upper and lower case, and out', async () => {
  await songbook.administrator();
  const phone = songbook.device();
  assert.equal((await phone.signIn('ada')).status, 200);
  assert.equal((await phone.person()).name, 'Ada');
  const { cookie } = phone;
  assert.equal((await phone.post('/api/sign-out')).status, 200);
  assert.equal(await phone.person(), null);
  const copied = await phone.fetch('/songs.json', { headers: { cookie } });
  assert.equal((await copied.json()).length, 1);
});

test('ignores spaces around the name, which keyboards of phones add', async () => {
  await songbook.administrator();
  for (const name of ['Ada ', ' ada'])
    assert.equal((await songbook.device().signIn(name)).status, 200);
});

test('does not tell whether the name or the password is wrong', async () => {
  await songbook.administrator();
  const answers = [
    await songbook.device().signIn('Ada', 'wrong password'),
    await songbook.device().signIn('Nobody'),
    await songbook.device().signIn('?'),
    await songbook.device().signIn('Ada', 'x'.repeat(500)),
  ];
  for (const answer of answers)
    assert.deepEqual(answer, { status: 401, error: 'WRONG_NAME_OR_PASSWORD' });
});

test('keeps people signed in until 400 days after the last use', async () => {
  await songbook.administrator();
  const phone = songbook.device();
  const body = { name: 'Ada', password: PASSWORD };
  const [cookie] = (await phone.fetch('/api/sign-in', { body })).headers.getSetCookie();
  assert.match(cookie, /Max-Age=34560000;.*HttpOnly; SameSite=Lax/);
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 399 * DAY });
  try {
    const answer = await phone.fetch('/api/me');
    assert.match(answer.headers.getSetCookie()[0], /Max-Age=34560000/);
    mock.timers.setTime(Date.now() + 399 * DAY);
    assert.equal((await phone.person()).name, 'Ada');
    mock.timers.setTime(Date.now() + 401 * DAY);
    assert.equal(await phone.person(), null);
  } finally {
    mock.timers.reset();
  }
});

test('ends all other sign-ins with a new password', async () => {
  const ada = await songbook.administrator();
  const ben = await songbook.member(ada, 'Ben');
  const id = await idOf(ada, 'Ben');
  const outdated = (await ada.post(`/api/accounts/${id}/new-password`)).link;
  const { link } = await ada.post(`/api/accounts/${id}/new-password`);
  const phone = songbook.device();
  assert.equal((await phone.use(outdated, undefined, 'a new password')).error, 'LINK_NOT_VALID');
  const secret = new URL(link).hash.slice(1);
  assert.equal((await phone.post('/api/link', { secret })).name, 'Ben');
  assert.equal((await phone.use(link, undefined, 'short')).error, 'PASSWORD_TOO_SHORT');
  assert.equal((await ben.person()).name, 'Ben');
  assert.equal((await phone.use(link, undefined, 'a new password')).status, 200);
  assert.equal((await phone.person()).name, 'Ben');
  assert.equal(await ben.person(), null);
  assert.equal((await ben.signIn('Ben')).status, 401);
  assert.equal((await ben.signIn('Ben', 'a new password')).status, 200);
});

test('takes the songs from a blocked person at once and gives them back later', async () => {
  const ada = await songbook.administrator();
  const ben = await songbook.member(ada, 'Ben');
  const id = await idOf(ada, 'Ben');
  const { link } = await ada.post(`/api/accounts/${id}/new-password`);
  const { accounts } = await ada.post(`/api/accounts/${id}`, { isBlocked: true });
  assert.equal(accounts.find((account) => account.id === id).isBlocked, true);
  assert.deepEqual(await ben.songs(), ['open']);
  assert.equal(await ben.person(), null);
  assert.deepEqual(await ben.signIn('Ben'), { status: 403, error: 'BLOCKED' });
  assert.equal((await ben.signIn('Ben', 'wrong password')).error, 'WRONG_NAME_OR_PASSWORD');
  assert.equal((await ben.use(link)).error, 'LINK_NOT_VALID');
  assert.equal((await ada.post(`/api/accounts/${id}/new-password`)).error, 'BLOCKED');
  await ada.post(`/api/accounts/${id}`, { isBlocked: false });
  assert.equal((await ben.signIn('Ben')).status, 200);
});

test('always keeps an administrator who is not blocked', async () => {
  const ada = await songbook.administrator();
  const ben = await songbook.member(ada, 'Ben');
  const [adaId, benId] = [await idOf(ada, 'Ada'), await idOf(ada, 'Ben')];
  const giveUp = { isAdministrator: false };
  const last = { status: 409, error: 'LAST_ADMINISTRATOR' };
  assert.deepEqual(await ada.post(`/api/accounts/${adaId}`, giveUp), last);
  assert.deepEqual(await ada.post(`/api/accounts/${adaId}`, { isBlocked: true }), last);
  await ada.post(`/api/accounts/${benId}`, { isAdministrator: true, isBlocked: true });
  assert.deepEqual(await ada.post(`/api/accounts/${adaId}`, giveUp), last);
  await ada.post(`/api/accounts/${benId}`, { isBlocked: false });
  await ben.signIn('Ben');
  const answers = await Promise.all([
    ada.post(`/api/accounts/${adaId}`, giveUp),
    ben.post(`/api/accounts/${benId}`, giveUp),
  ]);
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409]);
});

test('ends the links of an administrator who loses the role', async () => {
  const ada = await songbook.administrator();
  const ben = await songbook.member(ada, 'Ben');
  const id = await idOf(ada, 'Ben');
  await ada.post(`/api/accounts/${id}`, { isAdministrator: true });
  const { link } = await ben.post('/api/invitations');
  await ada.post(`/api/accounts/${id}`, { isAdministrator: false });
  assert.equal((await songbook.device().use(link, 'Eve')).error, 'LINK_NOT_VALID');
});

test('lets only administrators manage people', async () => {
  const ada = await songbook.administrator();
  const ben = await songbook.member(ada, 'Ben');
  const id = await idOf(ada, 'Ben');
  const attempts = ['/api/invitations', `/api/accounts/${id}`, `/api/accounts/${id}/new-password`];
  for (const [device, status] of [
    [ben, 403],
    [songbook.device(), 401],
  ]) {
    assert.equal((await device.fetch('/api/accounts')).status, status);
    for (const path of attempts)
      assert.equal((await device.post(path, { isAdministrator: true })).status, status, path);
  }
  assert.equal((await ben.person()).isAdministrator, false);
  assert.equal((await ada.post('/api/accounts/unknown', {})).error, 'NO_ACCOUNT');
  assert.equal((await ada.post(`/api/accounts/${id}`, { isBlocked: 'yes' })).error, 'NOT_VALID');
});

test('refuses requests from other pages and other addresses', async () => {
  const ada = await songbook.administrator();
  for (const origin of ['https://other.example.org', 'null', '']) {
    const answer = await ada.fetch('/api/invitations', { body: {}, headers: { origin } });
    assert.equal((await answer.json()).error, 'OTHER_ADDRESS', origin);
  }
  const other = new Device(`http://localhost:${songbook.port}/`);
  const { person, address } = await (await ada.fetch('/api/me')).json();
  assert.equal(person.name, 'Ada');
  assert.equal(address, songbook.address);
  assert.equal(new URL(other.address).origin === new URL(address).origin, false);
});

test('refuses bodies that are too long or no JSON', async () => {
  const device = songbook.device();
  assert.equal((await device.post('/api/sign-in', { name: 'x'.repeat(9000) })).status, 413);
  assert.equal((await device.post('/api/sign-in', { name: 5, password: [] })).status, 400);
  const form = { 'content-type': 'text/plain' };
  assert.equal((await device.fetch('/api/sign-in', { body: {}, headers: form })).status, 415);
  const broken = { method: 'POST', headers: { 'content-type': 'application/json' } };
  assert.equal((await device.fetch('/api/sign-in', { ...broken, body: undefined })).status, 400);
  assert.equal((await device.fetch('/api/me', { method: 'DELETE' })).status, 405);
});

async function attemptsUntilRefused(device, headersOf) {
  for (let attempt = 1; attempt <= 15; attempt++) {
    const body = { name: 'Ada', password: 'wrong password' };
    const { status } = await device.fetch('/api/sign-in', { body, headers: headersOf(attempt) });
    if (status === 429) return attempt;
  }
  return null;
}

test('ignores a forged address when no proxy is trusted', async () => {
  const direct = await startSongbook({ trustedProxies: [] });
  const warnings = mock.method(console, 'warn', () => undefined);
  try {
    await direct.administrator();
    const forged = (attempt) => ({ 'x-forwarded-for': `198.51.100.${attempt}` });
    assert.equal(await attemptsUntilRefused(direct.device(), forged), 11);
    assert.equal(warnings.mock.callCount(), 1);
    assert.match(warnings.mock.calls[0].arguments[0], /TRUSTED_PROXIES.*127\.0\.0\.1/);
  } finally {
    warnings.mock.restore();
    await direct.stop();
  }
});

test('counts attempts for each person behind a trusted proxy', async () => {
  const proxied = await startSongbook({ trustedProxies: ['127.0.0.1', '10.0.0.0/8'] });
  try {
    await proxied.administrator();
    const device = proxied.device();
    const forged = (attempt) => ({
      'x-forwarded-for': `198.51.100.${attempt}, 203.0.113.1, 10.1.2.3`,
    });
    assert.equal(await attemptsUntilRefused(device, forged), 11);
    const body = { name: 'Ada', password: PASSWORD };
    const signInFrom = (address) =>
      device.fetch('/api/sign-in', { body, headers: { 'x-forwarded-for': address } });
    assert.equal((await signInFrom('203.0.113.1')).status, 429);
    assert.equal((await signInFrom('203.0.113.2')).status, 200);
  } finally {
    await proxied.stop();
  }
});

test('checks the addresses of trusted proxies', () => {
  assert.deepEqual(readTrustedProxies(undefined), []);
  assert.deepEqual(readTrustedProxies('10.0.0.1, 172.16.0.0/12,fd00::/8'), [
    '10.0.0.1',
    '172.16.0.0/12',
    'fd00::/8',
  ]);
  for (const wrong of ['proxy', '10.0.0.1/33', '10.0.0.1/', '10.0.0.0/8/8'])
    assert.throws(() => readTrustedProxies(wrong), /TRUSTED_PROXIES/, wrong);
});

test('gives visitors only the public songs, and tells proxies to keep nothing', async () => {
  const ada = await songbook.administrator();
  const answer = await songbook.device().fetch('/songs.json');
  const text = await answer.text();
  assert.match(text, /Open/);
  assert.doesNotMatch(text, /Secret|Forgotten/i);
  assert.match(answer.headers.get('cache-control'), /private/);
  assert.match(answer.headers.get('vary'), /Cookie/);
  const headers = { 'if-none-match': answer.headers.get('etag') };
  assert.equal((await ada.fetch('/songs.json', { headers })).status, 200);
});

test('keeps accounts and sign-ins when the server starts again', async () => {
  const ada = await songbook.administrator();
  const { link } = await ada.post('/api/invitations');
  await songbook.restart();
  assert.equal((await ada.person()).name, 'Ada');
  assert.equal((await songbook.device().use(link, 'Ben')).status, 200);
});

test('stores neither passwords nor the secrets of links', async () => {
  const ada = await songbook.administrator();
  const { link } = await ada.post('/api/invitations');
  for (const name of await readdir(join(songbook.root, 'data'))) {
    const content = await readFile(join(songbook.root, 'data', name), 'latin1');
    assert.equal(content.includes(PASSWORD), false, name);
    assert.equal(content.includes(new URL(link).hash.slice(1)), false, name);
  }
});

test('refuses a damaged secret and names its file', async () => {
  const dataFolder = join(songbook.root, 'damaged-data');
  const settings = { dataFolder, publicUrl: songbook.address };
  (await openAccounts(settings)).close();
  assert.deepEqual((await readdir(dataFolder)).sort(), ['accounts.sqlite', 'secret']);
  for (const damaged of ['', 'short\n']) {
    await writeFile(join(dataFolder, 'secret'), damaged);
    await assert.rejects(openAccounts(settings), (error) => {
      assert.ok(error instanceof DataFolderError);
      assert.match(error.message, /damaged-data.secret .*Delete it/);
      return true;
    });
  }
});

test('copies the database before a new version changes it', async () => {
  const dataFolder = join(songbook.root, 'old-data');
  const settings = { dataFolder, publicUrl: songbook.address };
  (await openAccounts(settings)).close();
  const copy = 'accounts-before-last-change.sqlite';
  assert.equal((await readdir(dataFolder)).includes(copy), false);
  const database = new DatabaseSync(join(dataFolder, 'accounts.sqlite'));
  database.exec('ALTER TABLE user DROP COLUMN displayUsername');
  database.close();
  (await openAccounts(settings)).close();
  assert.equal((await readdir(dataFolder)).includes(copy), true);
});

test('does not start without a data folder and says what to do', async () => {
  const file = join(songbook.root, 'not-a-folder');
  await writeFile(file, '');
  const { code, errors } = await run(SERVER, [], {
    DATA_DIR: join(file, 'data'),
    APP_DIR: join(songbook.root, 'app'),
    PORT: '0',
  });
  assert.equal(code, 1);
  assert.match(errors, /data folder .*not-a-folder.* cannot be written to/);
  assert.match(errors, /install\.sh/);
  assert.match(errors, /chown 1000:1000 data/);
});

test('contacts nobody', async () => {
  const contacted = [];
  const original = globalThis.fetch;
  globalThis.fetch = (address, ...rest) => {
    contacted.push(new URL(address.url ?? address).host);
    return original(address, ...rest);
  };
  try {
    const ada = await songbook.administrator();
    await ada.signIn('Ada');
    await songbook.restart();
  } finally {
    globalThis.fetch = original;
  }
  assert.deepEqual([...new Set(contacted)], [new URL(songbook.address).host]);
});

test('helps an administrator who is locked out, while the server runs', async () => {
  const env = { DATA_DIR: join(songbook.root, 'data'), PUBLIC_URL: songbook.address };
  const first = await run(NEW_PASSWORD, [], env);
  assert.match(first.output, /no account yet.*link#/);
  const ada = await songbook.administrator();
  const ben = await songbook.member(ada, 'Ben');
  const { output } = await run(NEW_PASSWORD, [], env);
  assert.match(output, /New password for Ada/);
  const phone = songbook.device();
  const link = /http\S+/.exec(output)[0];
  assert.equal((await phone.use(link, undefined, 'a new password')).status, 200);
  assert.equal((await phone.person()).isAdministrator, true);
  assert.match((await run(NEW_PASSWORD, ['ben'], env)).output, /New password for Ben/);
  await phone.post(`/api/accounts/${await idOf(phone, 'Ben')}`, { isAdministrator: true });
  const unclear = await run(NEW_PASSWORD, [], env);
  assert.equal(unclear.code, 1);
  assert.match(unclear.output, /Ada, Ben/);
  assert.equal((await ben.person()).isAdministrator, true);
});

test('warns about addresses that are missing or not safe', () => {
  assert.match(adviceAbout(undefined, 8080), /http:\/\/localhost:8080/);
  assert.match(adviceAbout('http://192.168.1.5:7464', 8080), /without HTTPS/);
  assert.equal(adviceAbout('https://songs.example.org', 8080), null);
  assert.equal(adviceAbout('http://localhost:8080', 8080), null);
});
