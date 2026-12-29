import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Moment, Place } from '../../song-player/moment';
import { Performance, Player } from '../../song-player/player';
import type { SessionState } from '../../sessions/messages';
import { Session } from '../../sessions/session';
import { SessionSheet } from '../../sessions/session-sheet';
import { keepScreenOnWhileOpen } from '../../song-viewer/screen-wake-lock';
import { Settings, SONG_VIEWS } from '../../song-viewer/viewer-settings';
import { abcjs } from '../../common/music/abcjs';
import { keyOf, refrainIn, versesOf } from '../../song-viewer/lead-sheet';
import { preludeOf } from '../../song-player/prelude';
import { refrainOf } from '../../song-player/refrain';
import { SongLibrary } from '../../common/songs/song-collection';
import { Icon } from '../../common/ui/icon';
import { AdjustSheet } from './adjust-sheet';
import { FollowerBar } from '../../sessions/follower-bar';
import { Lyrics } from '../../song-viewer/ui/lyrics';
import { Notation } from '../../song-viewer/ui/notation';
import { PlayerBar } from '../../song-player/player-bar';

const ORIGINAL_TEMPO = 100;

@Component({
  selector: 'app-song-page',
  imports: [
    AdjustSheet,
    FollowerBar,
    Icon,
    Lyrics,
    Notation,
    PlayerBar,
    RouterLink,
    SessionSheet,
    TranslocoPipe,
  ],
  providers: [Player],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './song-page.html',
  styleUrl: './song-page.css',
})
export default class SongPage {
  readonly id = input.required<string>();

  protected readonly library = inject(SongLibrary);
  protected readonly settings = inject(Settings);
  protected readonly player = inject(Player);
  protected readonly session = inject(Session);
  protected readonly follows = computed(() => this.session.role() === 'follower');
  protected readonly views = SONG_VIEWS;

  protected readonly song = computed(() => this.library.find(this.id()));
  protected readonly transpose = signal(0);
  protected readonly tempo = signal(ORIGINAL_TEMPO);
  protected readonly playPrelude = signal(true);

  private readonly tune = computed(() => {
    const song = this.song();
    return song && abcjs.parseOnly(song.music, { visualTranspose: this.transpose() })[0];
  });
  protected readonly verses = computed(() => {
    const tune = this.tune();
    return tune ? versesOf(tune, this.song()!.music) : [];
  });
  private readonly refrain = computed(() => {
    const tune = this.tune();
    return tune ? refrainOf(tune, this.song()!.music) : null;
  });
  /** The verses in the order in which they are sung, with the refrain after the last one. */
  protected readonly sungParts = computed(() => {
    const [verses, refrain] = [this.verses(), this.refrain()];
    return refrain && verses.length
      ? [...verses, refrainIn(verses.at(-1)!, refrain.length)]
      : verses;
  });
  protected readonly prelude = computed(() => {
    const song = this.song();
    return song ? preludeOf(song) : null;
  });
  private readonly performance = computed<Performance | null>(() => {
    const song = this.song();
    return (
      (song && {
        music: song.music,
        prelude: this.playPrelude() ? this.prelude() : null,
        verses: this.verses().length,
        refrain: this.refrain(),
        transpose: this.transpose(),
        melody: this.settings.playMelody(),
        tempo: this.tempo(),
      }) ??
      null
    );
  });
  protected readonly key = computed(() => {
    const tune = this.tune();
    return tune ? keyOf(tune) : { note: '', minor: false };
  });

  constructor() {
    keepScreenOnWhileOpen();
    const title = inject(Title);
    effect(() => title.setTitle(this.song()?.title ?? 'Liederfunke'));
    effect(() => {
      const performance = this.performance();
      if (performance) untracked(() => this.player.configure(performance));
    });
    effect(() => {
      if (this.session.role() === 'none') untracked(() => this.player.stopFollowing());
    });
    effect(() => this.showPlaceOfLeader());
    effect(() => this.takeOverFromPreviousLeader());
    effect(() => {
      const state = this.sessionState(this.player.moment());
      if (state && this.session.canPublish()) untracked(() => this.session.publish(state));
    });
    inject(DestroyRef).onDestroy(() => this.showPauseToFollowers());
  }

  /** Followers must not continue with a song that the leader no longer plays for them. */
  protected showPauseToFollowers(): void {
    if (!this.song()) return;
    const { part, position }: Place = this.player.place();
    const state = this.sessionState({ part, position, playing: false, time: performance.now() });
    if (state) this.session.publish(state);
  }

  private showPlaceOfLeader(): void {
    const state = this.session.state();
    if (!this.follows() || !this.song()) return;
    const moment = state && this.momentIn(state);
    untracked(() => {
      if (moment) this.adopt(state);
      this.player.follow(moment ?? { ...this.player.place(), playing: false, time: 0 });
    });
  }

  private takeOverFromPreviousLeader(): void {
    const state = this.session.inherited();
    const moment = state && this.momentIn(state);
    if (!moment) return;
    untracked(() => {
      this.adopt(state);
      this.player.stopAt(moment);
      this.session.inherited.set(null);
    });
  }

  /** The place on the clock of this phone, if the state belongs to the open song. */
  private momentIn({ song, playing, part, position, at }: SessionState): Moment | null {
    const time = this.session.toLocalTime(at);
    if (time === null || song !== this.song()?.id) return null;
    return { playing, part, position, time };
  }

  private adopt({ transpose, tempo }: SessionState): void {
    this.transpose.set(transpose);
    this.tempo.set(tempo);
    this.playPrelude.set(true);
    this.player.configure(this.performance()!);
  }

  private sessionState({ playing, part, position, time }: Moment): SessionState | null {
    const song = this.song();
    if (!song) return null;
    return {
      song: song.id,
      transpose: this.transpose(),
      tempo: this.tempo(),
      playing,
      part,
      position,
      at: this.session.toServerTime(time),
    };
  }

  protected resetKeyAndTempo(): void {
    this.transpose.set(0);
    this.tempo.set(ORIGINAL_TEMPO);
  }
}
