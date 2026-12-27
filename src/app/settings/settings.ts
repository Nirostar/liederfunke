import { effect, Service } from '@angular/core';
import { storedSignal } from './stored-signal';

export type Appearance = 'system' | 'light' | 'dark';
export type SongView = 'notes' | 'lyrics';

export const APPEARANCES: readonly Appearance[] = ['system', 'light', 'dark'];
export const SONG_VIEWS: readonly SongView[] = ['notes', 'lyrics'];
export const SIZES = { min: 80, max: 200, step: 10 } as const;

const isBoolean = (value: unknown) => typeof value === 'boolean';
const isOneOf = (values: readonly unknown[]) => (value: unknown) => values.includes(value);

@Service()
export class Settings {
  readonly appearance = storedSignal<Appearance>('appearance', 'system', isOneOf(APPEARANCES));
  readonly keepScreenOn = storedSignal('keepScreenOn', true, isBoolean);
  readonly view = storedSignal<SongView>('view', 'notes', isOneOf(SONG_VIEWS));
  readonly size = storedSignal(
    'size',
    100,
    (value) => typeof value === 'number' && value >= SIZES.min && value <= SIZES.max,
  );
  readonly playMelody = storedSignal('playMelody', true, isBoolean);
  readonly playPrelude = storedSignal('playPrelude', true, isBoolean);

  constructor() {
    effect(() => {
      const appearance = this.appearance();
      document
        .querySelector('meta[name="color-scheme"]')
        ?.setAttribute('content', appearance === 'system' ? 'light dark' : appearance);
    });
  }
}
