import { DestroyRef, effect, inject, untracked } from '@angular/core';
import type { Moment, Place } from '../../common/music/place';
import type { SessionState } from '../../sessions/messages';
import { Session } from '../../sessions/session';
import { Player } from '../../song-player/player';
import { OpenSong } from './open-song';

/** Shows what the leader plays, or shows the followers what this phone plays. */
export class SharedPlayback {
  private readonly player = inject(Player);
  private readonly session = inject(Session);

  constructor(private readonly opened: OpenSong) {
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
  showPauseToFollowers(): void {
    if (!this.opened.song()) return;
    const { part, position }: Place = this.player.place();
    const state = this.sessionState({ part, position, playing: false, time: performance.now() });
    if (state) this.session.publish(state);
  }

  private showPlaceOfLeader(): void {
    const state = this.session.state();
    if (this.session.role() !== 'follower' || !this.opened.song()) return;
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
    if (time === null || song !== this.opened.song()?.id) return null;
    return { playing, part, position, time };
  }

  private adopt({ transpose, tempo }: SessionState): void {
    this.opened.transpose.set(transpose);
    this.opened.tempo.set(tempo);
    this.opened.playPrelude.set(true);
    this.player.configure(this.opened.performance()!);
  }

  private sessionState({ playing, part, position, time }: Moment): SessionState | null {
    const song = this.opened.song();
    if (!song) return null;
    return {
      song: song.id,
      transpose: this.opened.transpose(),
      tempo: this.opened.tempo(),
      playing,
      part,
      position,
      at: this.session.toServerTime(time),
    };
  }
}
