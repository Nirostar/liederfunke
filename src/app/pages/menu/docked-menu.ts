import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NewerRelease } from '../../app-version/newer-release';
import { LibrarySearch } from '../../song-library/library-search';
import { MenuContent } from './menu-content';

/** The menu beside the page. It lies outside of the pages, so that it stays as it is when another one opens. */
@Component({
  selector: 'app-docked-menu',
  imports: [MenuContent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside [attr.aria-label]="'menu.open' | transloco">
      <app-menu-content [withSearch]="true" />
    </aside>
  `,
  styles: `
    aside {
      position: fixed;
      inset-block: 0;
      inset-inline-start: 0;
      display: flex;
      flex-direction: column;
      inline-size: var(--docked-menu);
      padding: max(0.75rem, env(safe-area-inset-top)) 0.75rem
        max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
      border-inline-end: 1px solid var(--line);
      background: var(--raised);
    }
  `,
})
export class DockedMenu {
  constructor() {
    // Its folders take the place of the choice above the list.
    inject(LibrarySearch).category.set(null);
    void inject(NewerRelease).check();
  }
}
