import { WebSocketServer } from 'ws';
import { isPublic } from './songs.mjs';

export const SESSION_PATH = '/session';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const MINUTE = 60_000;
const DEFAULT_LIMITS = {
  messageBytes: 2048,
  sessions: 1000,
  connections: 1000,
  joinWithin: 10_000,
  pingEvery: 15_000,
  forgetEmptyAfter: 12 * 60 * MINUTE,
};

const isBetween = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;

function validState(state) {
  const { song, transpose, tempo, playing, part, position, at } = state ?? {};
  const isValid =
    typeof song === 'string' &&
    song.length <= 500 &&
    Number.isInteger(transpose) &&
    isBetween(transpose, -12, 12) &&
    isBetween(tempo, 10, 400) &&
    typeof playing === 'boolean' &&
    (part === 'prelude' || (Number.isInteger(part) && isBetween(part, 0, 999))) &&
    isBetween(position, 0, 1) &&
    Number.isFinite(at);
  return isValid ? { song, transpose, tempo, playing, part, position, at } : null;
}

function isValidLead(lead) {
  return (
    lead === undefined ||
    lead === 'claim' ||
    (Number.isSafeInteger(lead) && isBetween(lead, 0, Date.now() + MINUTE))
  );
}

/** Does not jump when the clock of the server is set. */
const serverTime = () => performance.timeOrigin + performance.now();

const send = (client, message) => client.send(JSON.stringify(message));

class Session {
  clients = new Set();
  leader = null;
  term = 0;
  state = null;
  /** The song of the state if it is not public. Guests get it from here, and only while it is open. */
  hiddenSong = null;
  emptySince = null;
  #waitingChange = null;
  #isChanging = false;

  join(client, lead) {
    this.clients.add(client);
    this.emptySince = null;
    // Terms contain the time, so that they also increase when the server was restarted in between.
    if (lead === 'claim') this.changeLeader(client, Math.max(this.term + 1, Date.now()));
    else if (lead !== undefined && lead >= this.term) this.changeLeader(client, lead);
  }

  changeLeader(client, term) {
    const previous = this.leader;
    this.leader = client;
    this.term = term;
    if (previous && previous !== client) send(previous, { type: 'role', leads: false });
  }

  leave(client) {
    this.clients.delete(client);
    if (this.leader === client) this.leader = null;
    if (this.clients.size === 0) this.emptySince = Date.now();
    this.announcePeople();
  }

  announcePeople() {
    const people = { type: 'people', count: this.clients.size, hasLeader: this.leader !== null };
    for (const client of this.clients) send(client, people);
  }

  /** Looking for a song takes a moment. Of the changes that arrive meanwhile, only the newest counts. */
  changeState(client, state, findSong) {
    if (client !== this.leader) return;
    this.#waitingChange = { client, state };
    if (!this.#isChanging) void this.#applyChanges(findSong);
  }

  async #applyChanges(findSong) {
    this.#isChanging = true;
    while (this.#waitingChange) {
      const { client, state } = this.#waitingChange;
      this.#waitingChange = null;
      try {
        await this.#applyState(client, state, findSong);
      } catch (error) {
        console.error('A session could not open a song:', error);
      }
    }
    this.#isChanging = false;
  }

  async #applyState(client, state, findSong) {
    if (client !== this.leader) return;
    if (state.song !== this.state?.song) {
      const song = await findSong(state.song);
      const isHidden = !song || !isPublic(song);
      if (isHidden && !(await client.isSignedIn())) {
        send(client, { type: 'refused', song: state.song });
        return;
      }
      // Somebody else may have taken over in the meantime.
      if (client !== this.leader) return;
      this.hiddenSong = song && isHidden ? song : null;
      for (const other of this.clients) this.showSong(other);
    }
    this.state = state;
    for (const other of this.clients) if (other !== client) send(other, { type: 'state', state });
  }

  /** Whoever is signed in has the song already. */
  showSong(client) {
    if (this.hiddenSong && client.isGuest) send(client, { type: 'song', song: this.hiddenSong });
  }
}

/** Lets phones follow a leader. Everything is kept in memory only. */
export function addSessions(
  server,
  { publicUrl, limits: changedLimits, findSong = async () => undefined, isSignedIn } = {},
) {
  const limits = { ...DEFAULT_LIMITS, ...changedLimits };
  const sessions = new Map();
  const sockets = new WebSocketServer({ noServer: true, maxPayload: limits.messageBytes });
  const publicHost = publicUrl && new URL(publicUrl).host;

  function comesFromTheApp({ headers }) {
    if (headers.origin === undefined) return true;
    const host = URL.canParse(headers.origin) ? new URL(headers.origin).host : null;
    return host !== null && (host === headers.host || host === publicHost);
  }

  function findOrCreate(id) {
    if (!sessions.has(id)) {
      if (sessions.size >= limits.sessions) return null;
      sessions.set(id, new Session());
    }
    return sessions.get(id);
  }

  function forgetEmptySessions() {
    for (const [id, { emptySince }] of sessions)
      if (emptySince !== null && Date.now() - emptySince >= limits.forgetEmptyAfter)
        sessions.delete(id);
  }

  function refuse(socket, status) {
    socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  }

  server.on('upgrade', (request, socket, head) => {
    socket.on('error', () => socket.destroy());
    connect(request, socket, head).catch((error) => {
      console.error('A phone could not connect:', error);
      refuse(socket, '500 Internal Server Error');
    });
  });

  async function connect(request, socket, head) {
    if (request.url.split('?')[0] !== SESSION_PATH) return refuse(socket, '404 Not Found');
    if (!comesFromTheApp(request)) return refuse(socket, '403 Forbidden');
    const checkSignIn = async () => (await isSignedIn?.(request.headers.cookie)) ?? false;
    const isGuest = !(await checkSignIn());
    if (sockets.clients.size >= limits.connections)
      return refuse(socket, '503 Service Unavailable');
    sockets.handleUpgrade(request, socket, head, (client) => {
      client.isGuest = isGuest;
      client.isSignedIn = checkSignIn;
      serve(client);
    });
  }

  function serve(client) {
    let session = null;
    const joinTimeout = setTimeout(
      () => client.close(1008, 'No session joined'),
      limits.joinWithin,
    );

    const answer = {
      time({ sent }) {
        if (!Number.isFinite(sent)) return false;
        send(client, { type: 'time', sent, server: serverTime() });
        return true;
      },
      join({ session: id, lead }) {
        if (session || typeof id !== 'string' || !UUID.test(id) || !isValidLead(lead)) return false;
        const found = findOrCreate(id);
        if (!found) {
          client.close(1013, 'Too many sessions');
          return true;
        }
        clearTimeout(joinTimeout);
        session = found;
        session.join(client, lead);
        const leads = session.leader === client;
        send(client, { type: 'role', leads, ...(leads && { term: session.term }), publicUrl });
        session.showSong(client);
        if (session.state) send(client, { type: 'state', state: session.state });
        session.announcePeople();
        return true;
      },
      state({ state }) {
        const valid = validState(state);
        if (!session || !valid) return false;
        session.changeState(client, valid, findSong);
        return true;
      },
    };

    client.isAlive = true;
    client.on('pong', () => (client.isAlive = true));
    client.on('error', (error) => console.info('A phone lost its session:', error.message));
    client.on('close', () => {
      clearTimeout(joinTimeout);
      session?.leave(client);
    });
    client.on('message', (data, isBinary) => {
      const message = isBinary ? null : parse(data);
      const isKnown = message !== null && Object.hasOwn(answer, message.type);
      if (!isKnown || !answer[message.type](message)) client.close(1008, 'Message not valid');
    });
  }

  function dropSilentPhones() {
    for (const client of sockets.clients) {
      if (!client.isAlive) client.terminate();
      client.isAlive = false;
      client.ping();
    }
  }

  const timers = [
    setInterval(dropSilentPhones, limits.pingEvery),
    setInterval(forgetEmptySessions, Math.min(MINUTE, limits.forgetEmptyAfter)),
  ];
  for (const timer of timers) timer.unref();

  return {
    get count() {
      return sessions.size;
    },
    close() {
      timers.forEach(clearInterval);
      for (const client of sockets.clients) client.terminate();
      sockets.close();
    },
  };
}

function parse(data) {
  try {
    const message = JSON.parse(data.toString());
    return typeof message === 'object' ? message : null;
  } catch {
    return null;
  }
}
