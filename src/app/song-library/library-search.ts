import { computed, inject, Service, signal } from '@angular/core';
import { searchable, Song } from '../common/songs/song';
import { SongCollection } from '../common/songs/song-collection';
import type { Folder } from './ui/song-tree';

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

  readonly folders = computed<readonly Folder[]>(() =>
    this.categories().map((name) => ({
      name,
      songs: this.collection.songs().filter((song) => belongsTo(song, name)),
    })),
  );
  readonly songsWithoutCategory = computed(() =>
    this.collection.songs().filter((song) => !song.categories.length),
  );

  /** The songs that contain all words of the search. */
  readonly matchesInAllCategories = computed<readonly Song[]>(() => {
    const words = searchable(this.query()).split(' ');
    return this.collection
      .songs()
      .filter((song) => words.every((word) => song.searchText.includes(word)));
  });
  readonly matches = computed<readonly Song[]>(() => {
    const category = this.category();
    return this.matchesInAllCategories().filter(
      (song) => category === null || belongsTo(song, category),
    );
  });
}

function belongsTo(song: Song, category: string): boolean {
  return song.categories.some((name) => searchable(name) === searchable(category));
}
