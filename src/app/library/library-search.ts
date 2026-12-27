import { Service, signal } from '@angular/core';

/** Keeps the search while a song is open, so that going back shows the same list. */
@Service()
export class LibrarySearch {
  readonly query = signal('');
}
