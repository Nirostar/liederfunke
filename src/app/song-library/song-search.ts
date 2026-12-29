import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LibrarySearch } from './library-search';
import { CategoryFilter } from './ui/category-filter';
import { SearchField } from './ui/search-field';

@Component({
  selector: 'app-song-search',
  imports: [CategoryFilter, SearchField, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-search-field [label]="'library.search' | transloco" [(query)]="search.query" />
    @if (search.categories().length) {
      <app-category-filter [categories]="search.categories()" [(chosen)]="search.category" />
    }
  `,
})
export class SongSearch {
  protected readonly search = inject(LibrarySearch);
}
