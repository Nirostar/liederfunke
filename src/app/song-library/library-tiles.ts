import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SongCollection } from '../common/songs/song-collection';
import { LibrarySearch } from './library-search';
import { CategoryTiles } from './ui/category-tiles';

@Component({
  selector: 'app-library-tiles',
  imports: [CategoryTiles, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-category-tiles
      [allLabel]="'menu.allSongs' | transloco"
      [total]="collection.songs().length"
      [folders]="search.folders()"
      (choose)="search.category.set($event)"
    />
  `,
})
export class LibraryTiles {
  protected readonly collection = inject(SongCollection);
  protected readonly search = inject(LibrarySearch);
}
