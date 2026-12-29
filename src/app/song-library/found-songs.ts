import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SongCollection } from '../common/songs/song-collection';
import { LibrarySearch } from './library-search';
import { SongList } from './ui/song-list';

@Component({
  selector: 'app-found-songs',
  imports: [SongList, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (collection.state()) {
      @case ('loading') {
        <p role="status">{{ 'library.loading' | transloco }}</p>
      }
      @case ('failed') {
        <p role="alert">{{ 'library.failed' | transloco }}</p>
        <button type="button" class="primary-button" (click)="collection.load()">
          {{ 'library.retry' | transloco }}
        </button>
      }
      @case ('ready') {
        <app-song-list [songs]="search.matches()">
          {{
            !search.query()
              ? ('library.empty' | transloco)
              : search.category() === null
                ? ('library.noMatch' | transloco: { query: search.query() })
                : ('library.noMatchInCategory'
                  | transloco: { query: search.query(), category: search.category() })
          }}
        </app-song-list>
      }
    }
  `,
})
export class FoundSongs {
  protected readonly collection = inject(SongCollection);
  protected readonly search = inject(LibrarySearch);
}
