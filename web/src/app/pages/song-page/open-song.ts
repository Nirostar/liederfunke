import { computed, inject, linkedSignal, Signal, WritableSignal } from '@angular/core';
import { abcjs } from '../../common/music/abcjs';
import { readSungTune } from '../../common/music/sung-words';
import { SongCollection } from '../../common/songs/song-collection';
import { Performance } from '../../song-player/player';
import { PlayerSettings } from '../../song-player/player-settings';
import { preludeOf } from '../../song-player/prelude';
import { refrainOf, refrainVersesOf } from '../../song-player/refrain';
import { Session } from '../../sessions/session';
import { keyOf, refrainIn, versesOf } from '../../song-viewer/lead-sheet';

const ORIGINAL_TEMPO = 100;

/** The song of the page with the adjustments that last until it is closed or another one takes its place. */
export class OpenSong {
  private readonly collection = inject(SongCollection);
  private readonly session = inject(Session);
  private readonly settings = inject(PlayerSettings);

  readonly song = computed(() => {
    const shared = this.session.sharedSong();
    return this.collection.find(this.id()) ?? (shared?.id === this.id() ? shared : undefined);
  });
  readonly transpose = this.untilNextSong(0);
  /** Percentage of the tempo in the song. */
  readonly tempo = this.untilNextSong<number>(ORIGINAL_TEMPO);
  readonly playPrelude = this.untilNextSong(true);

  private readonly tune = computed(() => {
    const song = this.song();
    return song && abcjs.parseOnly(song.music, { visualTranspose: this.transpose() })[0];
  });
  private readonly verses = computed(() => {
    const tune = this.tune();
    return tune ? versesOf(tune, this.song()!.music) : [];
  });
  private readonly refrain = computed(() => {
    const tune = this.tune();
    return tune ? refrainOf(tune, this.song()!.music) : null;
  });
  /** How many of the last verses start at the refrain. */
  private readonly refrainVerses = computed(() => {
    const [tune, refrain] = [this.tune(), this.refrain()];
    return tune && refrain
      ? refrainVersesOf(readSungTune(tune, this.song()!.music), refrain.start)
      : 0;
  });
  /** The verses in the order in which they are sung, with the refrain after the last one. */
  readonly sungParts = computed(() => {
    const [verses, refrain] = [this.verses(), this.refrain()];
    if (!refrain || !verses.length) return verses;
    const wholeVerses = verses.length - this.refrainVerses();
    return this.refrainVerses()
      ? verses.map((verse, index) => (index < wholeVerses ? verse : refrainIn(verse, refrain)))
      : [...verses, { ...refrainIn(verses.at(-1)!, refrain), label: '', isRefrain: true }];
  });
  private readonly prelude = computed(() => {
    const song = this.song();
    return song ? preludeOf(song) : null;
  });
  readonly hasPrelude = computed(() => this.prelude() !== null);
  readonly key = computed(() => {
    const tune = this.tune();
    return tune ? keyOf(tune) : { note: '', minor: false };
  });
  readonly performance = computed<Performance | null>(() => {
    const song = this.song();
    if (!song) return null;
    return {
      music: song.music,
      prelude: this.playPrelude() ? this.prelude() : null,
      verses: this.verses().length - this.refrainVerses(),
      refrain: this.refrain()?.music ?? null,
      refrainVerses: this.refrainVerses(),
      transpose: this.transpose(),
      melody: this.settings.playMelody(),
      tempo: this.tempo(),
    };
  });
  readonly hasOriginalKeyAndTempo = computed(
    () => this.transpose() === 0 && this.tempo() === ORIGINAL_TEMPO,
  );

  constructor(private readonly id: Signal<string>) {}

  resetKeyAndTempo(): void {
    this.transpose.set(0);
    this.tempo.set(ORIGINAL_TEMPO);
  }

  private untilNextSong<T>(value: T): WritableSignal<T> {
    return linkedSignal({ source: () => this.id(), computation: () => value });
  }
}
