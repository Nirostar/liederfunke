import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NewerRelease } from '../../app-version/newer-release';
import { VersionNote } from '../../app-version/version-note';
import { Icon } from '../../common/ui/icon';
import { SidePanel } from '../../common/ui/side-panel';
import { RejoinButton } from '../../sessions/rejoin-button';
import { Session } from '../../sessions/session';
import { SessionButton } from '../../sessions/session-button';
import { WaitingForLeader } from '../../sessions/waiting-for-leader';
import { FoundSongs } from '../../song-library/found-songs';
import { LibraryMenu } from '../../song-library/library-menu';
import { SongSearch } from '../../song-library/song-search';
import { SettingsSheet } from './settings-sheet';

@Component({
  selector: 'app-library-page',
  imports: [
    FoundSongs,
    Icon,
    LibraryMenu,
    RejoinButton,
    SessionButton,
    SettingsSheet,
    SidePanel,
    SongSearch,
    TranslocoPipe,
    VersionNote,
    WaitingForLeader,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library-page.html',
  styleUrl: './library-page.css',
})
export class LibraryPage {
  private readonly session = inject(Session);
  protected readonly follows = computed(() => this.session.role() === 'follower');
  protected readonly newerRelease = inject(NewerRelease);
  protected readonly menu = viewChild(SidePanel);
  protected readonly isMenuOpen = computed(() => this.menu()?.isOpen() ?? false);

  protected showList(): void {
    this.menu()?.close();
    window.scrollTo({ top: 0 });
  }
}
