import { computed, inject, Service, signal } from '@angular/core';
import { searchable, Song } from '../common/songs/song';
import { SongCollection } from '../common/songs/song-collection';
import type { Folder } from './ui/song-tree';

/** Keeps the search while a song is open, so that going back shows the same results. */
@Service()
export class LibrarySearch {
  private readonly collection = inject(SongCollection);
  readonly query = signal('');

  /** One folder for each category, named as the first song writes it. */
  readonly folders = computed<readonly Folder[]>(() => {
    const folders = new Map<string, { name: string; songs: Song[] }>();
    for (const song of this.collection.songs())
      for (const name of song.categories) {
        const key = searchable(name);
        const folder = folders.get(key) ?? { name, songs: [] };
        if (!folder.songs.includes(song)) folder.songs.push(song);
        folders.set(key, folder);
      }
    return [...folders.values()].sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly songsWithoutCategory = computed(() =>
    this.collection.songs().filter((song) => !song.categories.length),
  );

  /** The songs that contain all words of the search. */
  readonly matches = computed<readonly Song[]>(() => {
    const words = searchable(this.query()).split(' ');
    return this.collection
      .songs()
      .filter((song) => words.every((word) => song.searchText.includes(word)));
  });

  /** The words of a search that found nothing. */
  readonly missingSong = computed(() =>
    this.collection.state() === 'ready' && !this.matches().length ? this.query().trim() : '',
  );
}
