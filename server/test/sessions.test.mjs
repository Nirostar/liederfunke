import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { afterEach, test } from 'node:test';
import WebSocket from 'ws';
import { readPublicUrl } from '../src/public-url.mjs';
import { addSessions } from '../src/sessions.mjs';
import { SONGS } from './songbook.mjs';

const STATE = {
  song: 'stille-nacht',
  transpose: 2,
  tempo: 90,
  playing: true,
  part: 1,
  position: 0.4,
  at: 1234.5,
};

let stopServer = () => undefined;
afterEach(() => stopServer());

async function start(options, port = 0) {
  const server = createServer();
  const sessions = addSessions(server, { isSignedIn: async () => true, ...options });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  stopServer = async () => {
    sessions.close();
    server.close();
    await once(server, 'close');
  };
  return { sessions, port: server.address().port };
}

async function connect(port, options) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/session`, options);
  const received = [];
  const waiting = [];
  socket.on('message', (data) => {
    received.push(JSON.parse(data));
    waiting.forEach((check) => check());
  });
  await once(socket, 'open');
  return {
    socket,
    send: (message) => socket.send(JSON.stringify(message)),
    /** Takes the next message of this type, also one that has already arrived. */
    next: (type) =>
      new Promise((resolve) => {
        const check = () => {
          const index = received.findIndex((message) => message.type === type);
          if (index < 0) return;
          waiting.splice(waiting.indexOf(check), 1);
          resolve(received.splice(index, 1)[0]);
        };
        waiting.push(check);
        check();
      }),
    has: (type) => received.some((message) => message.type === type),
  };
}

async function join(port, session, lead, options) {
  const phone = await connect(port, options);
  phone.send({ type: 'join', session, lead });
  phone.role = await phone.next('role');
  return phone;
}

async function closeCode({ socket }) {
  const [code] = await once(socket, 'close');
  return code;
}

test('passes the state of the leader to followers, also to those who join later', async () => {
  const { port } = await start();
  const session = randomUUID();
  const leader = await join(port, session, 'claim');
  const early = await join(port, session);
  assert.equal(leader.role.leads, true);
  assert.equal(early.role.leads, false);
  leader.send({ type: 'state', state: { ...STATE, unknown: 'dropped' } });
  assert.deepEqual((await early.next('state')).state, STATE);
  const late = await join(port, session);
  assert.deepEqual((await late.next('state')).state, STATE);
  assert.equal(leader.has('state'), false);
});

test('keeps sessions apart and ignores the state of followers', async () => {
  const { port } = await start();
  const session = randomUUID();
  const leader = await join(port, session, 'claim');
  const follower = await join(port, session);
  const stranger = await join(port, randomUUID());
  follower.send({ type: 'state', state: { ...STATE, song: 'wrong' } });
  follower.send({ type: 'time', sent: 1 });
  await follower.next('time');
  leader.send({ type: 'state', state: STATE });
  assert.equal((await follower.next('state')).state.song, 'stille-nacht');
  stranger.send({ type: 'time', sent: 1 });
  await stranger.next('time');
  assert.equal(stranger.has('state'), false);
});

test('tells the previous leader about a takeover and does not let that person return as leader', async () => {
  const { port } = await start();
  const session = randomUUID();
  const first = await join(port, session, 'claim');
  const second = await join(port, session, 'claim');
  assert.ok(second.role.term > first.role.term);
  assert.equal((await first.next('role')).leads, false);
  first.socket.terminate();
  const returned = await join(port, session, first.role.term);
  assert.equal(returned.role.leads, false);
  assert.equal(second.has('role'), false);
});

test('lets a leader return when nobody has taken over', async () => {
  const { port } = await start();
  const session = randomUUID();
  const leader = await join(port, session, 'claim');
  const follower = await join(port, session);
  assert.deepEqual(await follower.next('people'), { type: 'people', count: 2, hasLeader: true });
  leader.socket.terminate();
  assert.deepEqual(await follower.next('people'), { type: 'people', count: 1, hasLeader: false });
  const returned = await join(port, session, leader.role.term);
  assert.equal(returned.role.leads, true);
  assert.deepEqual(await follower.next('people'), { type: 'people', count: 2, hasLeader: true });
});

test('accepts the newest leader after a restart, whoever returns first', async () => {
  const session = randomUUID();
  const { port } = await start();
  const first = await join(port, session, 'claim');
  const second = await join(port, session, 'claim');
  await stopServer();
  await start({}, port);
  const outdated = await join(port, session, first.role.term);
  const current = await join(port, session, second.role.term);
  assert.equal(current.role.leads, true);
  assert.equal((await outdated.next('role')).leads, false);
});

test('answers with its time and the address for invitations', async () => {
  const { port } = await start({ publicUrl: 'https://songs.example.org/' });
  const phone = await join(port, randomUUID());
  assert.equal(phone.role.publicUrl, 'https://songs.example.org/');
  phone.send({ type: 'time', sent: 42 });
  const answer = await phone.next('time');
  assert.equal(answer.sent, 42);
  assert.ok(Math.abs(answer.server - Date.now()) < 5000);
});

test('closes connections that do not follow the protocol, without affecting others', async () => {
  const { port } = await start();
  const session = randomUUID();
  const leader = await join(port, session, 'claim');
  const wrongMessages = [
    'no json',
    'null',
    '{"type":"toString"}',
    '{"type":"state"}',
    '{"type":"join","session":"evening"}',
    `{"type":"join","session":"${session}","lead":1e300}`,
  ];
  for (const text of wrongMessages) {
    const phone = await connect(port);
    phone.socket.send(text);
    assert.equal(await closeCode(phone), 1008, text);
  }
  for (const wrong of [{ position: 2 }, { part: -1 }, { transpose: 0.5 }, { song: 5 }]) {
    const phone = await join(port, randomUUID(), 'claim');
    phone.send({ type: 'state', state: { ...STATE, ...wrong } });
    assert.equal(await closeCode(phone), 1008, JSON.stringify(wrong));
  }
  const loud = await connect(port);
  loud.socket.on('error', () => undefined);
  loud.send({ type: 'join', session: 'x'.repeat(5000) });
  assert.equal(await closeCode(loud), 1009);
  leader.send({ type: 'time', sent: 1 });
  await leader.next('time');
});

test('limits connections and sessions and expects phones to join', async () => {
  const { port } = await start({ limits: { connections: 3, sessions: 1, joinWithin: 300 } });
  const first = await join(port, randomUUID());
  const second = await connect(port);
  second.send({ type: 'join', session: randomUUID() });
  assert.equal(await closeCode(second), 1013);
  const silent = [await connect(port), await connect(port)];
  await assert.rejects(connect(port), /503/);
  assert.deepEqual(await Promise.all(silent.map(closeCode)), [1008, 1008]);
  assert.equal(first.socket.readyState, WebSocket.OPEN);
});

test('only accepts the app itself', async () => {
  const { port } = await start({ publicUrl: 'https://songs.example.org/' });
  await connect(port, { origin: `http://127.0.0.1:${port}` });
  await connect(port, { origin: 'https://songs.example.org' });
  await assert.rejects(connect(port, { origin: 'https://other.example.org' }), /403/);
  await assert.rejects(connect(port, { origin: 'null' }), /403/);
  await assert.rejects(once(new WebSocket(`ws://127.0.0.1:${port}/other`), 'open'), /404/);
  await assert.rejects(once(new WebSocket(`ws://127.0.0.1:${port}//`), 'open'), /404/);
});

test('forgets a session some time after the last person left', async () => {
  const { port, sessions } = await start({ limits: { forgetEmptyAfter: 50 } });
  const phone = await join(port, randomUUID());
  await new Promise((done) => setTimeout(done, 150));
  assert.equal(sessions.count, 1);
  phone.socket.close();
  await new Promise((done) => setTimeout(done, 300));
  assert.equal(sessions.count, 0);
});

test('drops phones that disappeared without a word', async () => {
  const { port } = await start({ limits: { pingEvery: 100 } });
  const session = randomUUID();
  const follower = await join(port, session);
  const lost = await connect(port, { autoPong: false });
  lost.send({ type: 'join', session });
  await lost.next('role');
  await once(lost.socket, 'close');
  assert.equal(follower.socket.readyState, WebSocket.OPEN);
});

test('checks the address for invitations', () => {
  assert.equal(readPublicUrl(undefined), undefined);
  assert.equal(readPublicUrl(''), undefined);
  assert.equal(readPublicUrl('https://songs.example.org'), 'https://songs.example.org/');
  assert.throws(() => readPublicUrl('songs.example.org'), /PUBLIC_URL/);
});

const GUEST = {};
const MEMBER = { headers: { cookie: 'member' } };
const withSongs = {
  isSignedIn: async (cookie) => cookie === 'member',
  findSong: async (id) => (SONGS[id] ? { id, abc: SONGS[id] } : undefined),
};
const stateOf = (song, changes) => ({ type: 'state', state: { ...STATE, song, ...changes } });
const typesUntilAnswer = async (phone) => {
  phone.send({ type: 'time', sent: 1 });
  await phone.next('time');
  return ['song', 'state', 'refused'].filter(phone.has);
};

test('sends a song that is not public to guests only, before the state', async () => {
  const { port } = await start(withSongs);
  const session = randomUUID();
  const leader = await join(port, session, 'claim', MEMBER);
  const guest = await join(port, session, undefined, GUEST);
  const member = await join(port, session, undefined, MEMBER);
  const order = [];
  guest.socket.on('message', (data) => order.push(JSON.parse(data).type));
  leader.send(stateOf('secret'));
  assert.deepEqual((await guest.next('song')).song, { id: 'secret', abc: SONGS.secret });
  assert.equal((await guest.next('state')).state.song, 'secret');
  assert.deepEqual(order.slice(-2), ['song', 'state']);
  await member.next('state');
  assert.deepEqual(await typesUntilAnswer(member), []);

  const late = await join(port, session, undefined, GUEST);
  assert.equal((await late.next('song')).song.id, 'secret');
  leader.send(stateOf('secret', { part: 2 }));
  await guest.next('state');
  assert.deepEqual(await typesUntilAnswer(guest), []);

  leader.send(stateOf('open'));
  assert.equal((await guest.next('state')).state.song, 'open');
  const last = await join(port, session, undefined, GUEST);
  await last.next('state');
  assert.deepEqual(await typesUntilAnswer(last), []);
});

test('does not give songs to leaders who are not signed in', async () => {
  const { port } = await start(withSongs);
  const session = randomUUID();
  const leader = await join(port, session, 'claim', GUEST);
  const guest = await join(port, session, undefined, GUEST);
  for (const song of ['secret', 'forgotten', 'unknown']) {
    leader.send(stateOf(song));
    assert.deepEqual(await leader.next('refused'), { type: 'refused', song });
  }
  assert.deepEqual(await typesUntilAnswer(leader), []);
  assert.deepEqual(await typesUntilAnswer(guest), []);
  leader.send(stateOf('open'));
  assert.equal((await guest.next('state')).state.song, 'open');
});

test('lets a guest who takes over go on with the open song, but choose only public ones', async () => {
  const { port } = await start(withSongs);
  const session = randomUUID();
  const member = await join(port, session, 'claim', MEMBER);
  member.send(stateOf('secret'));
  const guest = await join(port, session, 'claim', GUEST);
  assert.equal((await guest.next('song')).song.id, 'secret');
  await guest.next('state');
  guest.send(stateOf('secret', { part: 3 }));
  assert.equal((await member.next('state')).state.part, 3);
  guest.send(stateOf('forgotten'));
  await guest.next('refused');
  guest.send(stateOf('open'));
  assert.equal((await member.next('state')).state.song, 'open');
  guest.send(stateOf('secret'));
  assert.equal((await guest.next('refused')).song, 'secret');
});

test('needs a signed-in leader for a song that is not public after a restart', async () => {
  const session = randomUUID();
  const { port } = await start(withSongs);
  await join(port, session, 'claim', MEMBER);
  const guest = await join(port, session, 'claim', GUEST);
  await stopServer();
  await start(withSongs, port);
  const returned = await join(port, session, guest.role.term, GUEST);
  assert.equal(returned.role.leads, true);
  returned.send(stateOf('secret'));
  await returned.next('refused');
  const member = await join(port, session, 'claim', MEMBER);
  member.send(stateOf('secret'));
  assert.equal((await returned.next('song')).song.id, 'secret');
});

test('asks again whether the leader is signed in when the song changes', async () => {
  let isBlocked = false;
  const { port } = await start({ ...withSongs, isSignedIn: async () => !isBlocked });
  const leader = await join(port, randomUUID(), 'claim', MEMBER);
  isBlocked = true;
  leader.send(stateOf('secret'));
  await leader.next('refused');
});

test('continues with the newest change after looking for a song', async () => {
  const slow = { open: 60, secret: 5 };
  const { port } = await start({
    ...withSongs,
    async findSong(id) {
      await new Promise((done) => setTimeout(done, slow[id]));
      return withSongs.findSong(id);
    },
  });
  const session = randomUUID();
  const leader = await join(port, session, 'claim', MEMBER);
  const guest = await join(port, session, undefined, GUEST);
  leader.send(stateOf('open'));
  leader.send(stateOf('open', { part: 2 }));
  leader.send(stateOf('secret'));
  const states = [];
  for (let count = 0; count < 2; count++) states.push((await guest.next('state')).state);
  assert.deepEqual(
    states.map(({ song, part }) => `${song} ${part}`),
    ['open 1', 'secret 1'],
  );
});

test('does not look for every song that somebody names in quick succession', async () => {
  let searches = 0;
  const { port } = await start({
    ...withSongs,
    async findSong() {
      searches++;
      await new Promise((done) => setTimeout(done, 100));
    },
  });
  const leader = await join(port, randomUUID(), 'claim', GUEST);
  for (let count = 0; count < 200; count++) leader.send(stateOf(`unknown-${count}`));
  while ((await leader.next('refused')).song !== 'unknown-199');
  assert.ok(searches < 10, `${searches} searches`);
});
