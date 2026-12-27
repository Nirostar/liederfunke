import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Player } from '../player/player';
import { keepScreenOnWhileOpen } from '../settings/screen-wake-lock';
import { Settings, SONG_VIEWS } from '../settings/settings';
import { abcjs } from '../songs/abcjs';
import { keyOf, versesOf } from '../songs/lead-sheet';
import { preludeOf } from '../songs/prelude';
import { SongLibrary } from '../songs/song-library';
import { Icon } from '../ui/icon';
import { AdjustSheet } from './adjust-sheet';
import { Lyrics } from './lyrics';
import { Notation } from './notation';
import { PlayerBar } from './player-bar';

const ORIGINAL_TEMPO = 100;

@Component({
  selector: 'app-song-page',
  imports: [AdjustSheet, Icon, Lyrics, Notation, PlayerBar, RouterLink, TranslocoPipe],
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
    return tune ? versesOf(tune) : [];
  });
  protected readonly prelude = computed(() => {
    const song = this.song();
    return song ? preludeOf(song) : null;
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
      const song = this.song();
      if (!song) return;
      const performance = {
        music: song.music,
        prelude: this.playPrelude() ? this.prelude() : null,
        verses: this.verses().length,
        transpose: this.transpose(),
        melody: this.settings.playMelody(),
        tempo: this.tempo(),
      };
      untracked(() => this.player.configure(performance));
    });
  }

  protected resetKeyAndTempo(): void {
    this.transpose.set(0);
    this.tempo.set(ORIGINAL_TEMPO);
  }
}
