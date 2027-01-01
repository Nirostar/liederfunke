import type { ClientMessage, ServerMessage } from './messages';
import { ServerClock } from './server-clock';

const FIRST_QUESTIONS = 5;
const FIRST_QUESTIONS_EVERY = 100;
const QUESTIONS_EVERY = 4000;
const LONGEST_WAIT_FOR_ANSWER = 6000;
const LONGEST_PAUSE = 10_000;

/** Everything that does not concern the connection itself. */
export type SessionMessage = Exclude<ServerMessage, { type: 'time' }>;

export interface ConnectionEvents {
  /** Called for every new connection. The time of the server is asked for before. */
  opened(): void;
  received(message: SessionMessage): void;
  /** Called with the difference between the clocks in milliseconds. */
  measured(difference: number): void;
  closed(): void;
}

/** Stays connected to the server until it is closed, and measures its time. */
export class SessionConnection {
  private socket: WebSocket | null = null;
  private clock = new ServerClock();
  /** When the oldest question without an answer was asked. */
  private waitingSince: number | null = null;
  private failures = 0;
  private nextQuestion: ReturnType<typeof setTimeout> | undefined;
  private nextAttempt: ReturnType<typeof setTimeout> | undefined;
  private isClosed = false;
  private readonly wakeUp = () => {
    if (document.visibilityState !== 'visible') return;
    if (this.socket?.readyState === WebSocket.OPEN) this.askForTime(1);
    else if (!this.socket) this.connect();
  };

  constructor(
    private readonly address: string,
    private readonly events: ConnectionEvents,
  ) {
    document.addEventListener('visibilitychange', this.wakeUp);
    window.addEventListener('online', this.wakeUp);
    this.connect();
  }

  send(message: ClientMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  /** Starts again, so that the server sees who uses this device now. */
  reconnect(): void {
    this.disconnect();
    this.connect();
  }

  close(): void {
    this.isClosed = true;
    document.removeEventListener('visibilitychange', this.wakeUp);
    window.removeEventListener('online', this.wakeUp);
    this.disconnect();
    clearTimeout(this.nextAttempt);
  }

  private connect(): void {
    clearTimeout(this.nextAttempt);
    const socket = new WebSocket(this.address);
    this.socket = socket;
    this.clock = new ServerClock();
    this.waitingSince = null;
    socket.onopen = () => {
      this.failures = 0;
      this.askForTime(FIRST_QUESTIONS);
      this.events.opened();
    };
    socket.onmessage = ({ data }) => this.receive(JSON.parse(data));
    socket.onclose = () => this.reconnectLater();
  }

  private receive(message: ServerMessage): void {
    if (message.type !== 'time') {
      this.events.received(message);
      return;
    }
    this.waitingSince = null;
    this.clock.measure(message.sent, message.server, performance.now());
    this.events.measured(this.clock.best!.difference);
  }

  private askForTime(quickQuestions: number): void {
    clearTimeout(this.nextQuestion);
    const sent = performance.now();
    if (this.waitingSince !== null && sent - this.waitingSince > LONGEST_WAIT_FOR_ANSWER) {
      this.reconnectLater();
      return;
    }
    this.waitingSince ??= sent;
    this.send({ type: 'time', sent });
    this.nextQuestion = setTimeout(
      () => this.askForTime(quickQuestions - 1),
      quickQuestions > 1 ? FIRST_QUESTIONS_EVERY : QUESTIONS_EVERY,
    );
  }

  private reconnectLater(): void {
    this.disconnect();
    this.events.closed();
    if (this.isClosed) return;
    const pause = Math.min(LONGEST_PAUSE, 500 * 2 ** this.failures++);
    // The phones of a group should not all return in the same moment.
    this.nextAttempt = setTimeout(() => this.connect(), pause * (0.75 + Math.random() / 2));
  }

  private disconnect(): void {
    clearTimeout(this.nextQuestion);
    if (!this.socket) return;
    this.socket.onopen = this.socket.onmessage = this.socket.onclose = null;
    this.socket.close();
    this.socket = null;
  }
}
