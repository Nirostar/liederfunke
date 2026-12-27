import { Service, signal } from '@angular/core';

/** Keeps the search and the category while a song is open, so that going back shows the same list. */
@Service()
export class LibrarySearch {
  readonly query = signal('');
  /** The chosen category, or null for all songs. */
  readonly category = signal<string | null>(null);
}
