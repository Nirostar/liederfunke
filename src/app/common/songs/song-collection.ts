import { computed, Service, signal } from '@angular/core';
import { parseSong, searchable, Song, SongFile } from './song';

export type LibraryState = 'loading' | 'ready' | 'failed';

@Service()
export class SongLibrary {
  private readonly loadedSongs = signal<readonly Song[]>([]);
  readonly songs = this.loadedSongs.asReadonly();
  readonly state = signal<LibraryState>('loading');
  private readonly songsById = computed(() => new Map(this.songs().map((song) => [song.id, song])));

  /** The names of all categories, each as the first song writes it. */
  readonly categories = computed<readonly string[]>(() => {
    const names = new Map<string, string>();
    for (const name of this.songs().flatMap((song) => song.categories))
      if (!names.has(searchable(name))) names.set(searchable(name), name);
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  });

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

  /** The songs that contain all words, within a category if one is given. */
  search(query: string, category: string | null): readonly Song[] {
    const words = searchable(query).split(' ');
    return this.songs().filter(
      (song) =>
        (category === null || belongsTo(song, category)) &&
        words.every((word) => song.searchText.includes(word)),
    );
  }
}

function belongsTo(song: Song, category: string): boolean {
  return song.categories.some((name) => searchable(name) === searchable(category));
}
