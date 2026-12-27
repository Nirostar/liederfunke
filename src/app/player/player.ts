import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { MidiBuffer, NoteTimingEvent, TimingCallbacks, TuneObject } from 'abcjs';
import { abcjs } from '../songs/abcjs';

export type PlayerState = 'stopped' | 'loading' | 'playing' | 'failed';

export interface Performance {
  readonly music: string;
  /** Tune that is played before the first verse. */
  readonly prelude: string | null;
  readonly verses: number;
  readonly transpose: number;
  readonly melody: boolean;
  /** Percentage of the tempo in the song. */
  readonly tempo: number;
}

interface PreparedSound {
  readonly buffer: MidiBuffer;
  readonly timer: TimingCallbacks;
}

interface PreparedPerformance {
  readonly song: PreparedSound;
  readonly prelude: PreparedSound | null;
}

const PIANO = 0;
const NYLON_GUITAR = 24;

@Injectable()
export class Player {
  readonly state = signal<PlayerState>('stopped');
  /** Index of the verse that is played. */
  readonly verse = signal(0);
  /** Position within the verse from 0 to 1. */
  readonly position = signal(0);
  /** Position of the sounding note in the ABC text. */
  readonly currentNote = signal<number | null>(null);
  /** Whether the prelude is heard, during which the position stays at the beginning of the song. */
  readonly isPrelude = signal(false);
  readonly isActive = computed(() => this.state() === 'playing' || this.state() === 'loading');

  private performance: Performance | null = null;
  private sound: PreparedPerformance | null = null;
  /** Changes whenever running preparations become obsolete. */
  private attempt = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.discardSound());
  }

  /** Applies changed settings and continues at the same position. */
  configure(performance: Performance): void {
    const isOtherSong = performance.music !== this.performance?.music;
    const continues = this.isActive() && !isOtherSong;
    this.performance = performance;
    this.discardSound();
    this.state.set('stopped');
    if (isOtherSong) {
      this.verse.set(0);
      this.position.set(0);
      this.currentNote.set(null);
    }
    if (continues) void this.play();
  }

  async play(): Promise<void> {
    if (!this.performance || this.isActive()) return;
    const attempt = ++this.attempt;
    this.state.set('loading');
    try {
      abcjs.synth.registerAudioContext();
      // Phones only allow sound that starts within the tap, so this must come before any waiting.
      await abcjs.synth.activeAudioContext().resume();
      const sound = this.sound ?? (await this.prepare(this.performance));
      if (attempt !== this.attempt) return;
      this.sound = sound;
      this.state.set('playing');
      if (sound.prelude && this.verse() === 0 && this.position() === 0) {
        this.isPrelude.set(true);
        this.currentNote.set(null);
        startSound(sound.prelude, 0);
      } else {
        startSound(sound.song, this.position());
      }
    } catch (error) {
      if (attempt !== this.attempt) return;
      console.error('The song could not be played', error);
      this.state.set('failed');
    }
  }

  pause(): void {
    this.attempt++;
    if (this.isPrelude()) {
      this.stopPrelude();
    } else if (this.state() === 'playing') {
      this.sound?.song.timer.pause();
      this.sound?.song.buffer.pause();
    }
    this.state.set('stopped');
  }

  seek(position: number): void {
    this.position.set(position);
    if (this.state() !== 'playing' || !this.sound) return;
    const { song } = this.sound;
    if (this.isPrelude()) {
      this.stopPrelude();
      startSound(song, position);
      return;
    }
    song.buffer.seek(position);
    song.timer.setProgress(position);
  }

  goToVerse(verse: number): void {
    this.verse.set(verse);
    this.seek(0);
  }

  private async prepare(performance: Performance): Promise<PreparedPerformance> {
    const song = await prepareSound(
      performance.music,
      performance,
      (event) => this.follow(event),
      (position) => this.position.set(position),
    );
    const prelude =
      performance.prelude === null
        ? null
        : await prepareSound(performance.prelude, performance, (event) => {
            if (!event) this.startSongAfterPrelude();
            return undefined;
          });
    return { song, prelude };
  }

  private startSongAfterPrelude(): void {
    if (!this.isPrelude() || !this.sound) return;
    this.stopPrelude();
    startSound(this.sound.song, 0);
  }

  private stopPrelude(): void {
    this.isPrelude.set(false);
    if (this.sound?.prelude) stopSound(this.sound.prelude);
  }

  private follow(event: NoteTimingEvent | null): 'continue' | undefined {
    if (event) {
      if (event.startChar !== undefined && event.startChar >= 0)
        this.currentNote.set(event.startChar);
      return undefined;
    }
    const { buffer, timer } = this.sound!.song;
    const lastVerse = this.performance!.verses - 1;
    this.position.set(0);
    timer.reset();
    buffer.stop();
    if (this.verse() < lastVerse) {
      this.verse.update((verse) => verse + 1);
      timer.start(0);
      buffer.seek(0);
      buffer.start();
      return 'continue';
    }
    timer.stop();
    this.verse.set(0);
    this.currentNote.set(null);
    this.state.set('stopped');
    return undefined;
  }

  private discardSound(): void {
    this.attempt++;
    this.stopPrelude();
    if (this.sound) stopSound(this.sound.song);
    this.sound = null;
  }
}

function startSound({ buffer, timer }: PreparedSound, position: number): void {
  buffer.seek(position);
  buffer.start();
  timer.start(position);
}

function stopSound({ buffer, timer }: PreparedSound): void {
  timer.stop();
  if (buffer.getIsRunning()) buffer.stop();
}

async function prepareSound(
  music: string,
  { transpose, melody, tempo }: Performance,
  onNote: (event: NoteTimingEvent | null) => 'continue' | undefined,
  onPosition: (position: number) => void = () => undefined,
): Promise<PreparedSound> {
  const tune = drawForTiming(music);
  const millisecondsPerMeasure = (tune.millisecondsPerMeasure() * 100) / tempo;
  const buffer = new abcjs.synth.CreateSynth();
  await buffer.init({
    visualObj: tune,
    millisecondsPerMeasure,
    options: {
      soundFontUrl: new URL('soundfont/', document.baseURI).href,
      soundFontVolumeMultiplier: 2.5,
      program: PIANO,
      chordprog: NYLON_GUITAR,
      bassprog: NYLON_GUITAR,
      midiTranspose: transpose,
      voicesOff: !melody,
    },
  });
  await buffer.prime();
  const timer = new abcjs.TimingCallbacks(tune, {
    qpm: (tune.getBeatsPerMeasure() / millisecondsPerMeasure) * 60_000,
    beatSubdivisions: 4,
    beatCallback: (beat: number, totalBeats: number) => onPosition(Math.min(1, beat / totalBeats)),
    eventCallback: onNote,
  });
  return { buffer, timer };
}

/** abcjs only calculates timing for a drawn tune. The views draw their own copy, which can change during playback. */
function drawForTiming(music: string): TuneObject {
  return abcjs.renderAbc(document.createElement('div'), music)[0];
}
