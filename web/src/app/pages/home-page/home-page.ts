import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Account } from '../../accounts/account';
import { UpdateOffer } from '../../app-version/update-offer';
import { SongCollection } from '../../common/songs/song-collection';
import { Session } from '../../sessions/session';
import { SessionCard } from '../../sessions/session-card';
import { WaitingForLeader } from '../../sessions/waiting-for-leader';
import { FoundSongs } from '../../song-library/found-songs';
import { LibrarySearch } from '../../song-library/library-search';
import { RecentSongs } from '../../song-library/recent-songs';
import { SearchField } from '../../song-library/ui/search-field';
import { SongList } from '../../song-library/ui/song-list';
import { WishSheet } from '../../song-wishes/wish-sheet';
import { Menu } from '../menu/menu';

/** The first page, with what people most likely want to do next. */
@Component({
  selector: 'app-home-page',
  imports: [
    FoundSongs,
    SearchField,
    SessionCard,
    SongList,
    TranslocoPipe,
    UpdateOffer,
    WaitingForLeader,
    WishSheet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  private readonly session = inject(Session);
  protected readonly account = inject(Account);
  protected readonly collection = inject(SongCollection);
  protected readonly search = inject(LibrarySearch);
  protected readonly recent = inject(RecentSongs);
  protected readonly menu = inject(Menu);
  protected readonly follows = computed(() => this.session.role() === 'follower');
  protected readonly needsAccount = computed(
    () =>
      !this.account.person() &&
      this.collection.state() === 'ready' &&
      !this.collection.songs().length,
  );
}
