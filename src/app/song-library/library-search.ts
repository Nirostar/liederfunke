import { computed, inject, Service, signal } from '@angular/core';
import { searchable, Song } from '../common/songs/song';
import { SongCollection } from '../common/songs/song-collection';

/** Keeps the search and the category while a song is open, so that going back shows the same list. */
@Service()
export class LibrarySearch {
  private readonly collection = inject(SongCollection);
  readonly query = signal('');
  /** The chosen category, or null for all songs. */
  readonly category = signal<string | null>(null);

  /** The names of all categories, each as the first song writes it. */
  readonly categories = computed<readonly string[]>(() => {
    const names = new Map<string, string>();
    for (const name of this.collection.songs().flatMap((song) => song.categories))
      if (!names.has(searchable(name))) names.set(searchable(name), name);
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  });

  /** The songs of the category that contain all words of the search. */
  readonly matches = computed<readonly Song[]>(() => {
    const words = searchable(this.query()).split(' ');
    const category = this.category();
    return this.collection
      .songs()
      .filter(
        (song) =>
          (category === null || belongsTo(song, category)) &&
          words.every((word) => song.searchText.includes(word)),
      );
  });
}

function belongsTo(song: Song, category: string): boolean {
  return song.categories.some((name) => searchable(name) === searchable(category));
}
