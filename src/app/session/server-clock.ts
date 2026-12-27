interface Measurement {
  /** Milliseconds from the question to the answer. */
  readonly latency: number;
  /** What has to be added to the clock of this phone to get the time of the server. */
  readonly difference: number;
}

const REMEMBERED_MEASUREMENTS = 8;
const TOLERANCE = 5;

/** Knows the time of the server, although answers need some time and both clocks differ. */
export class ServerClock {
  private measurements: readonly Measurement[] = [];

  /** The answer is assumed to be from halfway between the question and its arrival. */
  measure(sent: number, server: number, received: number): void {
    const latest = {
      latency: received - sent,
      difference: server - (sent + received) / 2,
    };
    this.measurements = [
      ...this.measurements.filter((earlier) => canBothBeTrue(earlier, latest)),
      latest,
    ].slice(-REMEMBERED_MEASUREMENTS);
  }

  /** The measurement with the lowest latency leaves the least room for errors. */
  get best(): Measurement | null {
    return this.measurements.reduce<Measurement | null>(
      (best, next) => (best && best.latency < next.latency ? best : next),
      null,
    );
  }
}

/** Fails when one of the clocks was set or stood still in between, for example while the phone slept. */
function canBothBeTrue(a: Measurement, b: Measurement): boolean {
  return Math.abs(a.difference - b.difference) <= (a.latency + b.latency) / 2 + TOLERANCE;
}
