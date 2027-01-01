import { computed, Service, signal } from '@angular/core';
import { parseSong, Song } from '../common/songs/song';
import { storedSignal } from '../common/stored-signal';
import type { Lead, People, SessionState } from './messages';
import { SessionConnection, SessionMessage } from './session-connection';
import { isSessionId, newSessionId } from './session-id';
import { sessionLinks } from './session-links';

export type Role = 'none' | 'leader' | 'follower';
export type Notice = 'lostLead' | 'notShared';

interface LastSession {
  readonly session: string;
  /** Number of the lead, which the server compares when a leader returns. */
  readonly term: number | null;
  /** When this phone was last connected. */
  readonly seen: number;
}

/** The server forgets empty sessions after the same time. */
const REMEMBERED_FOR = 12 * 60 * 60 * 1000;
const LEAD_OF_THIS_TAB = 'liederfunke.lead';
const NOBODY: People = { count: 0, hasLeader: false };
/** Smaller changes of the measured clock would only make the highlight restless. */
const RELEVANT_CLOCK_CHANGE = 10;

/** Follows a leader together with others, or leads them. */
@Service()
export class Session {
  readonly id = signal<string | null>(null);
  /** A leader stays leader without a connection, until the server says otherwise. */
  readonly role = signal<Role>('none');
  readonly connected = signal(false);
  readonly people = signal<People>(NOBODY);
  /** What the leader shows. */
  readonly state = signal<SessionState | null>(null);
  /** What the previous leader showed when this phone took over or returned. */
  readonly inherited = signal<SessionState | null>(null);
  readonly starting = signal(false);
  readonly startFailed = signal(false);
  /** What has just happened without the person doing it. */
  readonly notice = signal<Notice | null>(null);
  /** The open song, if the leader shares it with people who may not see it otherwise. It is never stored. */
  readonly sharedSong = signal<Song | null>(null);

  private readonly publicUrl = signal<string | null>(null);
  readonly links = computed(() => {
    const id = this.id();
    return id === null ? null : sessionLinks(id, this.publicUrl() ?? document.baseURI);
  });

  private readonly lastSession = storedSignal<LastSession | null>(
    'lastSession',
    null,
    (value) => value === null || isLastSession(value),
  );
  readonly canRejoin = computed(() => {
    const last = this.lastSession();
    return this.role() === 'none' && last !== null && Date.now() - last.seen < REMEMBERED_FOR;
  });

  private readonly clockDifference = signal<number | null>(null);
  /** Whether the server has confirmed the role since this phone joined. */
  private readonly confirmed = signal(false);
  readonly canPublish = computed(
    () =>
      this.role() === 'leader' &&
      this.confirmed() &&
      this.clockDifference() !== null &&
      this.inherited() === null,
  );

  private connection: SessionConnection | null = null;
  private lead: Lead;
  private expectsInheritance = false;

  start(): void {
    this.leave();
    this.starting.set(true);
    this.startFailed.set(false);
    this.connect(newSessionId(), 'claim');
  }

  /** Joins with the address. This tab remembers if it has led the session before. */
  join(id: string, wantsLead: boolean): void {
    const lead = wantsLead ? (leadOfThisTab(id) ?? 'claim') : undefined;
    this.enter(id, lead);
  }

  rejoin(): void {
    const last = this.lastSession();
    if (last) this.enter(last.session, last.term ?? undefined);
  }

  leave(): void {
    sessionStorageSafely((storage) => storage.removeItem(LEAD_OF_THIS_TAB));
    this.disconnect();
  }

  /** Keeps the role. Needed when somebody signs in or out during the session. */
  reconnect(): void {
    if (this.role() !== 'none') this.connection?.reconnect();
  }

  private disconnect(): void {
    this.connection?.close();
    this.connection = null;
    this.id.set(null);
    this.role.set('none');
    this.connected.set(false);
    this.confirmed.set(false);
    this.starting.set(false);
    this.state.set(null);
    this.sharedSong.set(null);
    this.inherited.set(null);
    this.people.set(NOBODY);
    this.clockDifference.set(null);
  }

  /** Shows this to all followers. */
  publish(state: SessionState): void {
    if (!this.canPublish()) return;
    this.forgetOtherSongs(state);
    this.state.set(state);
    this.connection?.send({ type: 'state', state });
  }

  /** Time of the server for a time on the clock of this phone. */
  toServerTime(time: number): number {
    return time + (this.clockDifference() ?? 0);
  }

  /** Time on the clock of this phone, or null as long as the server has not told its time. */
  toLocalTime(serverTime: number): number | null {
    const difference = this.clockDifference();
    return difference === null ? null : serverTime - difference;
  }

  private enter(id: string, lead: Lead): void {
    this.disconnect();
    this.id.set(id);
    this.role.set(lead === undefined ? 'follower' : 'leader');
    this.connect(id, lead);
  }

  private connect(id: string, lead: Lead): void {
    this.lead = lead;
    this.expectsInheritance = lead !== undefined;
    const address = new URL('session', document.baseURI);
    address.protocol = address.protocol.replace('http', 'ws');
    this.connection = new SessionConnection(address.href, {
      opened: () => this.connection!.send({ type: 'join', session: id, lead: this.lead }),
      received: (message) => this.receive(id, message),
      measured: (difference) => {
        const known = this.clockDifference();
        if (known === null || Math.abs(known - difference) > RELEVANT_CLOCK_CHANGE)
          this.clockDifference.set(difference);
        if (this.connected()) this.remember(id);
      },
      closed: () => {
        this.connected.set(false);
        if (!this.starting()) return;
        this.leave();
        this.startFailed.set(true);
      },
    });
  }

  private receive(id: string, message: SessionMessage): void {
    switch (message.type) {
      case 'role':
        this.changeRole(id, message.leads, message.term);
        if (message.publicUrl) this.publicUrl.set(message.publicUrl);
        break;
      case 'song':
        this.sharedSong.set(parseSong(message.song));
        break;
      case 'refused':
        this.notice.set('notShared');
        break;
      case 'state':
        this.forgetOtherSongs(message.state);
        if (this.role() === 'follower') this.state.set(message.state);
        else if (this.expectsInheritance) this.inherited.set(message.state);
        this.expectsInheritance = false;
        break;
      case 'people':
        this.people.set({ count: message.count, hasLeader: message.hasLeader });
        this.expectsInheritance = false;
        this.confirmed.set(true);
        break;
    }
  }

  private forgetOtherSongs({ song }: SessionState): void {
    if (this.sharedSong()?.id !== song) this.sharedSong.set(null);
  }

  private changeRole(id: string, leads: boolean, term: number | undefined): void {
    if (!leads && this.role() === 'leader') this.notice.set('lostLead');
    this.lead = leads ? term : undefined;
    this.starting.set(false);
    this.id.set(id);
    this.role.set(leads ? 'leader' : 'follower');
    this.connected.set(true);
    if (!leads) this.inherited.set(null);
    sessionStorageSafely((storage) => {
      if (leads) storage.setItem(LEAD_OF_THIS_TAB, JSON.stringify({ session: id, term }));
      else storage.removeItem(LEAD_OF_THIS_TAB);
    });
    this.remember(id);
    // The server may have been restarted, or has missed changes while this leader was away.
    const state = this.state();
    if (leads && this.confirmed() && state) this.connection?.send({ type: 'state', state });
  }

  private remember(session: string): void {
    const term = typeof this.lead === 'number' ? this.lead : null;
    this.lastSession.set({ session, term, seen: Date.now() });
  }
}

function isLastSession(value: unknown): value is LastSession {
  const { session, term, seen } = (value ?? {}) as Partial<LastSession>;
  return (
    isSessionId(session) &&
    (term === null || Number.isSafeInteger(term)) &&
    typeof seen === 'number'
  );
}

function leadOfThisTab(id: string): number | undefined {
  return sessionStorageSafely((storage) => {
    const { session, term } = JSON.parse(storage.getItem(LEAD_OF_THIS_TAB) ?? '{}');
    return session === id && Number.isSafeInteger(term) ? term : undefined;
  });
}

/** Browsers can forbid the storage. The session then works until the page is loaded again. */
function sessionStorageSafely<T>(use: (storage: Storage) => T): T | undefined {
  try {
    return use(sessionStorage);
  } catch {
    return undefined;
  }
}
