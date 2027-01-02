import { computed, Service, signal } from '@angular/core';
import { parseSong, Song, SongFile } from './song';

export type CollectionState = 'loading' | 'ready' | 'failed';

/** All songs that the person may see. */
@Service()
export class SongCollection {
  private readonly loadedSongs = signal<readonly Song[]>([]);
  readonly songs = this.loadedSongs.asReadonly();
  readonly state = signal<CollectionState>('loading');
  private files = new Map<Song, string>();
  private loads = 0;
  private readonly songsById = computed(() => new Map(this.songs().map((song) => [song.id, song])));

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const load = ++this.loads;
    this.state.set('loading');
    try {
      const response = await fetch('songs.json');
      if (!response.ok) throw new Error(`songs.json answered with status ${response.status}`);
      const files: SongFile[] = await response.json();
      // Another person may use the device by now.
      if (load !== this.loads) return;
      const songs = this.parse(files);
      this.loadedSongs.set(songs.sort((a, b) => a.title.localeCompare(b.title)));
      this.state.set('ready');
    } catch (error) {
      if (load !== this.loads) return;
      console.error('The songs could not be loaded', error);
      this.state.set('failed');
    }
  }

  /** Deletes the saved copy first. With slow reception, the service worker would answer with it. */
  async loadForAnotherPerson(): Promise<void> {
    this.loads++;
    await deleteSavedSongs();
    await this.load();
  }

  keepOnlyPublicSongs(): void {
    this.loads++;
    this.loadedSongs.update((songs) => songs.filter((song) => song.isPublic));
  }

  /** Songs that have not changed stay the same objects, so that playback goes on. */
  private parse(files: readonly SongFile[]): Song[] {
    const known = this.files;
    this.files = new Map(
      files.map((file) => {
        const song = this.find(file.id);
        return [song && known.get(song) === file.abc ? song : parseSong(file), file.abc];
      }),
    );
    return [...this.files.keys()];
  }

  find(id: string): Song | undefined {
    return this.songsById().get(id);
  }
}

async function deleteSavedSongs(): Promise<void> {
  // Without HTTPS there is no service worker, and nothing is saved.
  if (!('caches' in window)) return;
  const address = new URL('songs.json', document.baseURI).href;
  try {
    for (const name of await caches.keys()) await (await caches.open(name)).delete(address);
  } catch (error) {
    console.warn('The saved songs could not be deleted', error);
  }
}
