import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SongCollection } from '../../common/songs/song-collection';
import { Icon } from '../../common/ui/icon';
import { Session } from '../../sessions/session';
import { SessionCard } from '../../sessions/session-card';
import { WaitingForLeader } from '../../sessions/waiting-for-leader';
import { FoundSongs } from '../../song-library/found-songs';
import { LibrarySearch } from '../../song-library/library-search';
import { LibraryTiles } from '../../song-library/library-tiles';
import { RecentSongs } from '../../song-library/recent-songs';
import { SearchField } from '../../song-library/ui/search-field';
import { SongList } from '../../song-library/ui/song-list';
import { Menu } from '../menu/menu';
import { MenuButton } from '../menu/menu-button';
import { SettingsSheet } from '../settings-sheet';

/** The first page, with what people most likely want to do next. */
@Component({
  selector: 'app-home-page',
  imports: [
    FoundSongs,
    Icon,
    LibraryTiles,
    MenuButton,
    SearchField,
    SessionCard,
    SettingsSheet,
    SongList,
    TranslocoPipe,
    WaitingForLeader,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  private readonly session = inject(Session);
  protected readonly collection = inject(SongCollection);
  protected readonly search = inject(LibrarySearch);
  protected readonly recent = inject(RecentSongs);
  protected readonly menu = inject(Menu);
  protected readonly follows = computed(() => this.session.role() === 'follower');

  constructor() {
    // The search of this page covers all songs.
    this.search.category.set(null);
  }
}
