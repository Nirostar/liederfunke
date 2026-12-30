import { Service } from '@angular/core';
import { storedSignal } from '../common/stored-signal';

@Service()
export class PlayerSettings {
  readonly playMelody = storedSignal('playMelody', true, (value) => typeof value === 'boolean');
}
