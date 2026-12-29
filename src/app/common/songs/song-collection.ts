import { computed, Service, signal } from '@angular/core';
import { parseSong, Song, SongFile } from './song';

export type CollectionState = 'loading' | 'ready' | 'failed';

/** All songs of the server. */
@Service()
export class SongCollection {
  private readonly loadedSongs = signal<readonly Song[]>([]);
  readonly songs = this.loadedSongs.asReadonly();
  readonly state = signal<CollectionState>('loading');
  private readonly songsById = computed(() => new Map(this.songs().map((song) => [song.id, song])));

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.state.set('loading');
    try {
      const response = await fetch('songs.json');
      if (!response.ok) throw new Error(`songs.json answered with status ${response.status}`);
      const files: SongFile[] = await response.json();
      const songs = files.map(parseSong);
      this.loadedSongs.set(songs.sort((a, b) => a.title.localeCompare(b.title)));
      this.state.set('ready');
    } catch (error) {
      console.error('The songs could not be loaded', error);
      this.state.set('failed');
    }
  }

  find(id: string): Song | undefined {
    return this.songsById().get(id);
  }
}
