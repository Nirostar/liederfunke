import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../../common/ui/icon';
import { RejoinButton } from '../../sessions/rejoin-button';
import { Session } from '../../sessions/session';
import { SessionButton } from '../../sessions/session-button';
import { WaitingForLeader } from '../../sessions/waiting-for-leader';
import { FoundSongs } from '../../song-library/found-songs';
import { SongSearch } from '../../song-library/song-search';
import { MainMenu } from '../main-menu';
import { SettingsSheet } from './settings-sheet';

@Component({
  selector: 'app-library-page',
  imports: [
    FoundSongs,
    Icon,
    MainMenu,
    RejoinButton,
    SessionButton,
    SettingsSheet,
    SongSearch,
    TranslocoPipe,
    WaitingForLeader,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library-page.html',
  styleUrl: './library-page.css',
})
export class LibraryPage {
  private readonly session = inject(Session);
  protected readonly follows = computed(() => this.session.role() === 'follower');
}
