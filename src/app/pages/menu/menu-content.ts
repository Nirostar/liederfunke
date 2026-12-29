import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { VersionNote } from '../../app-version/version-note';
import { RejoinButton } from '../../sessions/rejoin-button';
import { SessionNavigation } from '../../sessions/session-navigation';
import { LibraryMenu } from '../../song-library/library-menu';

@Component({
  selector: 'app-menu-content',
  imports: [LibraryMenu, RejoinButton, VersionNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-library-menu
      [withSearch]="withSearch()"
      [openSong]="navigation.openSong() ?? null"
      (left)="left.emit()"
    />
    <app-rejoin-button (rejoined)="left.emit()" />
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
  readonly left = output();
  protected readonly navigation = inject(SessionNavigation);
}
