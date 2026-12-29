import { computed, inject, Service } from '@angular/core';
import { SongCollection } from '../common/songs/song-collection';
import { storedSignal } from '../common/stored-signal';

const LIMIT = 5;

/** The songs that were opened last on this device, the newest first. */
@Service()
export class RecentSongs {
  private readonly collection = inject(SongCollection);
  private readonly ids = storedSignal<readonly string[]>(
    'recentSongs',
    [],
    (value) => Array.isArray(value) && value.every((id) => typeof id === 'string'),
  );
  readonly songs = computed(() => this.ids().flatMap((id) => this.collection.find(id) ?? []));

  add(id: string): void {
    this.ids.update((ids) => [id, ...ids.filter((other) => other !== id)].slice(0, LIMIT));
  }
}
