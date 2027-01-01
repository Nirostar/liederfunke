import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AccountMenu } from '../../accounts/account-menu';
import { UpdateOffer } from '../../app-version/update-offer';
import { VersionNote } from '../../app-version/version-note';
import { Icon } from '../../common/ui/icon';
import { RejoinButton } from '../../sessions/rejoin-button';
import { SessionNavigation } from '../../sessions/session-navigation';
import { LibraryMenu } from '../../song-library/library-menu';
import { SettingsSheet } from './settings-sheet';

@Component({
  selector: 'app-menu-content',
  imports: [
    AccountMenu,
    Icon,
    LibraryMenu,
    RejoinButton,
    SettingsSheet,
    TranslocoPipe,
    UpdateOffer,
    VersionNote,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-library-menu [openSong]="navigation.openSong() ?? null" (left)="left.emit()" />
    <app-rejoin-button (rejoined)="left.emit()" />
    <button type="button" class="menu-entry" (click)="settingsSheet.open()">
      <app-icon name="settings" />
      {{ 'settings.open' | transloco }}
    </button>
    <app-account-menu (left)="left.emit()" />
    <app-update-offer />
    <app-version-note />
    <app-settings-sheet #settingsSheet />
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
  `,
})
export class MenuContent {
  /** Something was chosen that takes the place of the menu. */
  readonly left = output();
  protected readonly navigation = inject(SessionNavigation);
}
