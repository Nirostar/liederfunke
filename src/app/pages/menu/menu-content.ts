import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { VersionNote } from '../../app-version/version-note';
import { SessionNavigation } from '../../sessions/session-navigation';
import { LibraryMenu } from '../../song-library/library-menu';

@Component({
  selector: 'app-menu-content',
  imports: [LibraryMenu, VersionNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-library-menu
      [withSearch]="withSearch()"
      [openSong]="navigation.openSong() ?? null"
      (listed)="listed.emit()"
    />
    <app-version-note />
  `,
  styles: `
    :host {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-block-size: 0;
    }
    app-library-menu {
      flex: 1;
    }
    app-version-note {
      padding-block-start: 0.75rem;
    }
  `,
})
export class MenuContent {
  readonly withSearch = input(false);
  readonly listed = output();
  protected readonly navigation = inject(SessionNavigation);
}
