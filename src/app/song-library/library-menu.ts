import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LibrarySearch } from './library-search';
import { CategoryMenu } from './ui/category-menu';

@Component({
  selector: 'app-library-menu',
  imports: [CategoryMenu, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-category-menu
      [label]="'library.title' | transloco"
      [categories]="search.categories()"
      [chosen]="search.category()"
      (choose)="list($event)"
    />
  `,
})
export class LibraryMenu {
  protected readonly search = inject(LibrarySearch);
  /** The list shows something else now, and does so from the top. */
  readonly listed = output();

  protected list(category: string | null): void {
    this.search.category.set(category);
    this.search.query.set('');
    this.listed.emit();
  }
}
