import { ServerClock } from './server-clock';

const SERVER_AHEAD = 5_000_000;

function measure(clock: ServerClock, sent: number, there: number, back: number, ahead: number) {
  clock.measure(sent, sent + there + ahead, sent + there + back);
}

describe('ServerClock', () => {
  it('knows nothing before the first answer', () => {
    expect(new ServerClock().best).toBeNull();
  });

  it('measures latency and difference of the clocks', () => {
    const clock = new ServerClock();
    measure(clock, 1000, 20, 20, SERVER_AHEAD);
    expect(clock.best).toEqual({ latency: 40, difference: SERVER_AHEAD });
  });

  it('is not misled by answers that arrive late', () => {
    const clock = new ServerClock();
    measure(clock, 1000, 10, 400, SERVER_AHEAD);
    measure(clock, 2000, 12, 14, SERVER_AHEAD);
    measure(clock, 3000, 10, 700, SERVER_AHEAD);
    expect(Math.abs(clock.best!.difference - SERVER_AHEAD)).toBeLessThanOrEqual(1);
  });

  it('starts again when a clock was changed', () => {
    const clock = new ServerClock();
    measure(clock, 1000, 5, 5, SERVER_AHEAD);
    measure(clock, 2000, 50, 50, SERVER_AHEAD + 60_000);
    expect(clock.best!.difference).toBe(SERVER_AHEAD + 60_000);
  });

  it('forgets old measurements, so that slow drift is followed', () => {
    const clock = new ServerClock();
    measure(clock, 0, 1, 1, SERVER_AHEAD);
    for (let i = 1; i <= 8; i++) measure(clock, i * 1000, 5, 5, SERVER_AHEAD + 4);
    expect(clock.best!.difference).toBe(SERVER_AHEAD + 4);
  });
});
