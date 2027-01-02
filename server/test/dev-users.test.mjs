import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { readDevUsers } from '../src/dev-users.mjs';
import { startSongbook } from './songbook.mjs';

const ADMIN = { name: 'admin', password: 'admin' };
const BEN = { name: 'Ben', password: 'b:n' };

let songbook;
beforeEach(async () => (songbook = await startSongbook({ devUsers: [ADMIN, BEN] })));
afterEach(() => songbook.stop());

async function signedIn({ name, password }) {
  const device = songbook.device();
  await device.signIn(name, password);
  return device;
}
const whoAmI = async (device) => (await device.fetch('/api/me')).json();

test('reads names and passwords', () => {
  assert.deepEqual(readDevUsers(' admin:admin, Ben:b:n ,'), [ADMIN, BEN]);
  assert.deepEqual(readDevUsers(undefined), []);
  for (const value of ['secret', 'admin:', ':secret'])
    assert.throws(
      () => readDevUsers(value),
      ({ message }) => /DEV_USERS.*entry 1/.test(message) && !message.includes('secret'),
    );
});

test('creates the users, of whom the first is an administrator', async () => {
  const admin = await signedIn(ADMIN);
  const ben = await signedIn(BEN);
  assert.deepEqual(await admin.person(), { name: 'admin', isAdministrator: true });
  assert.deepEqual(await ben.person(), { name: 'Ben', isAdministrator: false });
});

test('tells only administrators about them', async () => {
  assert.equal((await whoAmI(await signedIn(ADMIN))).hasDevUsers, true);
  assert.equal('hasDevUsers' in (await whoAmI(await signedIn(BEN))), false);
  assert.equal('hasDevUsers' in (await whoAmI(songbook.device())), false);
});

test('keeps people signed in after a restart, unless their password has changed', async () => {
  const admin = await signedIn(ADMIN);
  const ben = await signedIn(BEN);
  await songbook.restart({ devUsers: [ADMIN, { ...BEN, password: 'new' }] });
  assert.equal((await admin.person()).name, 'admin');
  assert.equal(await ben.person(), null);
  assert.equal((await songbook.device().signIn('Ben', 'new')).status, 200);
});

test('deletes users who are no longer listed, but nobody else', async () => {
  const admin = await signedIn(ADMIN);
  const cleo = await songbook.member(admin, 'Cleo');
  const { link } = await admin.post('/api/invitations');
  await songbook.restart({ devUsers: [] });
  assert.equal(await admin.person(), null);
  assert.equal((await songbook.device().signIn('admin', 'admin')).status, 401);
  assert.equal((await songbook.device().use(link, 'Eve')).error, 'LINK_NOT_VALID');
  assert.equal((await cleo.person()).name, 'Cleo');
  assert.deepEqual(
    songbook.accounts.list().map(({ name }) => name),
    ['Cleo'],
  );
});

test('leaves an account as it is that a person has created', async () => {
  await songbook.restart({ devUsers: [] });
  const ada = await songbook.administrator('Ada');
  const warn = mock.method(console, 'warn', () => {});
  await songbook.restart({ devUsers: [ADMIN, { name: 'ada', password: 'ada' }] });
  assert.match(warn.mock.calls[0].arguments[0], /does not change the account ada/);
  warn.mock.restore();
  assert.equal((await songbook.device().signIn('Ada', 'ada')).status, 401);
  assert.equal((await ada.person()).isAdministrator, true);
  await songbook.restart({ devUsers: [] });
  assert.equal((await ada.person()).name, 'Ada');
});

test('refuses names that are not possible', async () => {
  const users = [ADMIN, { name: '<b>', password: 'secret' }];
  await assert.rejects(songbook.accounts.setDevUsers(users), /DEV_USERS.*entry 2/);
});
