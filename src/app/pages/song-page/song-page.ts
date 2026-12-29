import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SongCollection } from '../../common/songs/song-collection';
import { Icon } from '../../common/ui/icon';
import { FollowerBar } from '../../sessions/follower-bar';
import { Session } from '../../sessions/session';
import { SessionButton } from '../../sessions/session-button';
import { PartName } from '../../song-player/part-name';
import { Player } from '../../song-player/player';
import { PlayerBar } from '../../song-player/player-bar';
import { keepScreenOnWhileOpen } from '../../song-viewer/screen-wake-lock';
import { RecentSongs } from '../../song-library/recent-songs';
import { SizeButtons } from '../../song-viewer/size-buttons';
import { SongViewer } from '../../song-viewer/song-viewer';
import { ViewChoice } from '../../song-viewer/view-choice';
import { Menu } from '../menu/menu';
import { MenuButton } from '../menu/menu-button';
import { AdjustSheet } from './adjust-sheet';
import { OpenSong } from './open-song';
import { SharedPlayback } from './shared-playback';

@Component({
  selector: 'app-song-page',
  imports: [
    AdjustSheet,
    FollowerBar,
    Icon,
    MenuButton,
    PartName,
    PlayerBar,
    RouterLink,
    SessionButton,
    SizeButtons,
    SongViewer,
    TranslocoPipe,
    ViewChoice,
  ],
  providers: [Player],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './song-page.html',
  styleUrl: './song-page.css',
})
export default class SongPage {
  readonly id = input.required<string>();

  protected readonly collection = inject(SongCollection);
  protected readonly player = inject(Player);
  private readonly session = inject(Session);
  protected readonly opened = new OpenSong(this.id);
  protected readonly song = this.opened.song;
  protected readonly follows = computed(() => this.session.role() === 'follower');
  protected readonly menu = inject(Menu);
  protected readonly leadsWithoutConnection = computed(
    () => this.session.role() === 'leader' && !this.session.connected(),
  );
  protected readonly sharedPlayback: SharedPlayback;

  constructor() {
    keepScreenOnWhileOpen();
    const title = inject(Title);
    const recent = inject(RecentSongs);
    effect(() => {
      const song = this.song();
      if (song) untracked(() => recent.add(song.id));
    });
    effect(() => title.setTitle(this.song()?.title ?? 'Liederfunke'));
    effect(() => {
      const performance = this.opened.performance();
      if (performance) untracked(() => this.player.configure(performance));
    });
    // Its effects need the configured player, and effects run in the order in which they are created.
    this.sharedPlayback = new SharedPlayback(this.opened);
  }
}
