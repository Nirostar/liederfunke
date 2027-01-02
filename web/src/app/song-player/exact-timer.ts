import type { AnimationOptions, TimingCallbacks, TuneObject } from 'abcjs';
import { abcjs } from '../common/music/abcjs';

/** The type definitions of abcjs leave out this property. */
interface TimerWithTempo {
  qpm: number;
}

/** A timer that keeps pace with the sound. The constructor of abcjs cuts the decimals off the tempo. */
export function exactTimer(
  tune: TuneObject,
  millisecondsPerMeasure: number,
  options: Omit<AnimationOptions, 'qpm'>,
): TimingCallbacks {
  const qpm = (tune.getBeatsPerMeasure() / millisecondsPerMeasure) * 60_000;
  const timer = new abcjs.TimingCallbacks(tune, { ...options, qpm });
  (timer as unknown as TimerWithTempo).qpm = qpm;
  timer.replaceTarget(tune);
  return timer;
}
