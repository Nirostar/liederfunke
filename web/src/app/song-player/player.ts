import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import type { MidiBuffer, NoteTimingEvent, TimingCallbacks, TuneObject } from 'abcjs';
import { abcjs } from '../common/music/abcjs';
import type { Moment, Part, Place, SoundingNote } from '../common/music/place';
import { NotePlace, notePlacesOf } from '../common/music/sung-words';
import {
  BEGINNING,
  lastPart,
  Lengths,
  placeAt,
  placeInSong,
  positionInSong,
  SongParts,
} from './moment';
import { showEveryPass } from './passes';

export type PlayerState = 'stopped' | 'loading' | 'playing' | 'failed';

export interface Performance {
  readonly music: string;
  /** Tune that is played before the first verse. */
  readonly prelude: string | null;
  readonly verses: number;
  /** Tune that is played after the last verse. It shares its character positions with the music. */
  readonly refrain: string | null;
  /** How many verses after the others consist only of the refrain. */
  readonly refrainVerses: number;
  readonly transpose: number;
  readonly melody: boolean;
  /** Percentage of the tempo in the song. */
  readonly tempo: number;
}

interface PreparedTune {
  readonly tune: TuneObject;
  readonly millisecondsPerMeasure: number;
  readonly timer: TimingCallbacks;
  /** Duration in milliseconds. */
  readonly length: number;
  readonly notes: ReadonlyMap<NoteTimingEvent, SoundingNote>;
  audio: MidiBuffer | null;
}

interface PreparedPerformance {
  readonly song: PreparedTune;
  readonly prelude: PreparedTune | null;
  readonly refrain: PreparedTune | null;
}

const PIANO = 0;
const NYLON_GUITAR = 24;
/** Milliseconds up to which a follower does not correct its place. */
const TOLERATED_DIFFERENCE = 80;

@Injectable()
export class Player {
  readonly state = signal<PlayerState>('stopped');
  /** Index of the verse that is played, or the number of verses during the refrain after the last one. */
  readonly verse = signal(0);
  /** Position within the verse or refrain from 0 to 1. */
  readonly position = signal(0);
  readonly currentNote = signal<SoundingNote | null>(null);
  /** Whether the prelude is heard, during which the position stays at the beginning of the song. */
  readonly isPrelude = signal(false);
  private readonly parts = signal<SongParts>({ verses: 1, verse: 1, refrain: 0, refrains: 0 });
  private readonly refrainVerses = signal(0);
  readonly verseCount = computed(() => this.parts().verses + this.refrainVerses());
  /** Whether the refrain is played again with the words of the last verse. */
  readonly isRefrain = computed(() => this.playsRefrain() && this.refrainVerses() === 0);
  private readonly playsRefrain = computed(
    () => this.parts().refrain > 0 && this.verse() >= this.parts().verses,
  );
  /** Index of the last verse, or of the refrain after it. */
  readonly lastPart = computed(() => lastPart(this.parts()));
  /** Position within the whole song from 0 to 1. */
  readonly songPosition = computed(() =>
    positionInSong({ part: this.verse(), position: this.position() }, this.parts()),
  );
  readonly isActive = computed(() => this.state() === 'playing' || this.state() === 'loading');

  private readonly lastChange = signal<Moment>({ ...BEGINNING, playing: false, time: 0 });
  /** Changes whenever the music starts, stops or continues at another place. */
  readonly moment = this.lastChange.asReadonly();

  private performance: Performance | null = null;
  private prepared: PreparedPerformance | null = null;
  /** The place of the leader, whom this player follows without sound. */
  private leader: Moment | null = null;
  /** Changes whenever running preparations become obsolete. */
  private attempt = 0;

  constructor() {
    const document = inject(DOCUMENT);
    const catchUpWhenVisible = () => {
      if (document.visibilityState === 'visible') this.catchUp();
    };
    document.addEventListener('visibilitychange', catchUpWhenVisible);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', catchUpWhenVisible);
      this.halt();
    });
  }

  /** Applies changed settings and continues at the same position. */
  configure(performance: Performance): void {
    if (performance === this.performance) return;
    const isOtherSong = performance.music !== this.performance?.music;
    const continues = this.isActive() && !isOtherSong;
    this.halt();
    this.performance = performance;
    this.prepared = null;
    this.parts.set({
      verses: Math.max(1, performance.verses),
      verse: 1,
      refrain: performance.refrain === null ? 0 : this.refrainPerVerse(),
      refrains: Math.max(1, performance.refrainVerses),
    });
    this.refrainVerses.set(performance.refrainVerses);
    if (isOtherSong) {
      this.leader = null;
      this.returnToBeginning();
      return;
    }
    if (this.leader) this.catchUp();
    else if (continues) void this.play();
  }

  async play(): Promise<void> {
    if (!this.performance || this.isActive()) return;
    this.leader = null;
    const attempt = ++this.attempt;
    this.state.set('loading');
    try {
      abcjs.synth.registerAudioContext();
      // Phones only allow sound that starts within the tap, so this must come before any waiting.
      await abcjs.synth.activeAudioContext().resume();
      const { performance } = this;
      const { song, prelude, refrain } = this.prepare();
      for (const tune of [song, prelude, refrain])
        if (tune) tune.audio ??= await loadAudio(tune, performance);
      if (attempt !== this.attempt) return;
      const startsWithPrelude = prelude && this.verse() === 0 && this.position() === 0;
      if (startsWithPrelude) this.start('prelude', 0);
      else this.start(this.verse(), this.position());
    } catch (error) {
      if (attempt !== this.attempt) return;
      console.error('The song could not be played', error);
      this.state.set('failed');
    }
  }

  pause(): void {
    const { part, position } = this.place();
    this.halt();
    this.rest({ part, position });
  }

  seek(position: number): void {
    if (this.state() === 'playing') this.start(this.verse(), position);
    else this.rest({ part: this.verse(), position });
  }

  seekInSong(songPosition: number): void {
    const { part, position } = placeInSong(songPosition, this.parts());
    if (part !== 'prelude') this.verse.set(part);
    this.seek(position);
  }

  goToVerse(verse: number): void {
    this.verse.set(verse);
    this.seek(0);
  }

  /** Shows the place of the leader without any sound. */
  follow(leader: Moment): void {
    if (!this.leader) this.halt();
    this.leader = leader;
    this.catchUp();
  }

  stopFollowing(): void {
    if (!this.leader) return;
    this.pause();
    this.leader = null;
  }

  /** Stops at the place that somebody else has reached. */
  stopAt(moment: Moment): void {
    this.halt();
    this.leader = null;
    this.rest(placeAt(moment, this.lengths(), performance.now()) ?? BEGINNING);
  }

  /** The place that has been reached by now. */
  place(): Place {
    if (!this.performance) return BEGINNING;
    return placeAt(this.moment(), this.lengths(), performance.now()) ?? BEGINNING;
  }

  private catchUp(): void {
    if (!this.leader || !this.performance) return;
    const place = placeAt(this.leader, this.lengths(), performance.now());
    if (!place || !this.leader.playing) {
      this.halt();
      if (!place || (place.part === 0 && place.position === 0)) this.returnToBeginning();
      else this.rest(place);
      return;
    }
    if (this.state() !== 'playing' || !this.isNear(place)) this.start(place.part, place.position);
  }

  private isNear({ part, position }: Place): boolean {
    const own = this.place();
    const lengths = this.lengths();
    const length =
      part === 'prelude'
        ? lengths.prelude
        : part >= lengths.verses
          ? lengths.refrain
          : lengths.verse;
    return own.part === part && Math.abs(own.position - position) * length < TOLERATED_DIFFERENCE;
  }

  private start(part: Part, position: number): void {
    this.stopTunes();
    const { song, prelude, refrain } = this.prepare();
    const isPrelude = part === 'prelude' && prelude !== null;
    this.isPrelude.set(isPrelude);
    if (isPrelude) this.currentNote.set(null);
    this.verse.set(part === 'prelude' ? 0 : part);
    this.position.set(part === 'prelude' ? 0 : position);
    this.state.set('playing');
    this.lastChange.set({ part, position, playing: true, time: performance.now() });
    const { audio, timer } = (isPrelude ? prelude : this.playsRefrain() ? refrain : null) ?? song;
    if (audio && !this.leader) {
      audio.seek(position);
      audio.start();
    }
    timer.start(position);
  }

  private halt(): void {
    this.attempt++;
    this.stopTunes();
    this.isPrelude.set(false);
    this.state.set('stopped');
  }

  private returnToBeginning(): void {
    this.currentNote.set(null);
    this.rest(BEGINNING);
  }

  /** A prelude is not continued, but starts again. */
  private rest(place: Place): void {
    const { part, position } = place.part === 'prelude' ? BEGINNING : place;
    this.verse.set(part === 'prelude' ? 0 : part);
    this.position.set(position);
    this.lastChange.set({ part, position, playing: false, time: performance.now() });
  }

  private stopTunes(): void {
    if (!this.prepared) return;
    for (const tune of Object.values<PreparedTune | null>({ ...this.prepared })) {
      tune?.timer.stop();
      if (tune?.audio?.getIsRunning()) tune.audio.stop();
    }
  }

  private prepare(): PreparedPerformance {
    if (this.prepared) return this.prepared;
    const performance = this.performance!;
    const song = prepareTune(
      performance.music,
      performance,
      (event) => this.followSong(event),
      (position) => this.position.set(position),
    );
    const prelude =
      performance.prelude === null
        ? null
        : prepareTune(performance.prelude, performance, (event) => {
            if (!event && this.isPrelude()) this.start(0, 0);
            return undefined;
          });
    const refrain =
      performance.refrain === null
        ? null
        : prepareTune(
            performance.refrain,
            performance,
            (event) => this.followRefrain(event),
            (position) => this.position.set(position),
            notePlacesOf(song.tune),
          );
    return (this.prepared = { song, prelude, refrain });
  }

  private refrainPerVerse(): number {
    const { song, refrain } = this.prepare();
    return refrain ? refrain.length / song.length : 0;
  }

  private lengths(): Lengths {
    const { song, prelude, refrain } = this.prepare();
    return {
      prelude: prelude?.length ?? 0,
      refrain: refrain?.length ?? 0,
      verse: song.length,
      verses: this.parts().verses,
      refrains: this.parts().refrains,
    };
  }

  private followSong(event: NoteTimingEvent | null): 'continue' | undefined {
    if (event) {
      this.show(this.prepared?.song.notes.get(event));
      return undefined;
    }
    if (this.verse() < this.lastPart()) {
      this.start(this.verse() + 1, 0);
      return this.playsRefrain() ? undefined : 'continue';
    }
    this.end();
    return undefined;
  }

  private followRefrain(event: NoteTimingEvent | null): 'continue' | undefined {
    if (event) {
      this.show(this.prepared?.refrain?.notes.get(event));
      return undefined;
    }
    if (!this.playsRefrain()) return undefined;
    if (this.verse() < this.lastPart()) {
      this.start(this.verse() + 1, 0);
      return 'continue';
    }
    this.end();
    return undefined;
  }

  private show(note: SoundingNote | undefined): void {
    if (note) this.currentNote.set(note);
  }

  private end(): void {
    this.halt();
    this.returnToBeginning();
  }
}

function prepareTune(
  music: string,
  { tempo }: Performance,
  onNote: (event: NoteTimingEvent | null) => 'continue' | undefined,
  onPosition: (position: number) => void = () => undefined,
  places?: ReadonlyMap<number, NotePlace>,
): PreparedTune {
  const tune = drawForTiming(music);
  const millisecondsPerMeasure = (tune.millisecondsPerMeasure() * 100) / tempo;
  const timer = new abcjs.TimingCallbacks(tune, {
    qpm: (tune.getBeatsPerMeasure() / millisecondsPerMeasure) * 60_000,
    beatSubdivisions: 4,
    beatCallback: (beat: number, totalBeats: number) => onPosition(Math.min(1, beat / totalBeats)),
    eventCallback: onNote,
  });
  const length = timer.noteTimings.at(-1)?.milliseconds ?? 0;
  const notes = soundingNotes(timer.noteTimings, places ?? notePlacesOf(tune));
  return { tune, millisecondsPerMeasure, timer, length, notes, audio: null };
}

/** The first time a note sounds is its first pass, and so on. */
function soundingNotes(
  events: readonly NoteTimingEvent[],
  places: ReadonlyMap<number, NotePlace>,
): Map<NoteTimingEvent, SoundingNote> {
  const timesPlayed = new Map<number, number>();
  const notes = new Map<NoteTimingEvent, SoundingNote>();
  for (const event of events) {
    const { startChar: start } = event;
    const place = start === undefined ? undefined : places.get(start);
    if (start === undefined || !place) continue;
    const times = timesPlayed.get(start) ?? 0;
    timesPlayed.set(start, times + 1);
    const pass = place.passes[times] ?? place.passes.at(-1)!;
    notes.set(event, { start, section: place.section, pass });
  }
  return notes;
}

async function loadAudio(
  { tune, millisecondsPerMeasure }: PreparedTune,
  { transpose, melody }: Performance,
): Promise<MidiBuffer> {
  const audio = new abcjs.synth.CreateSynth();
  await audio.init({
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
  await audio.prime();
  return audio;
}

/** abcjs only calculates timing for a drawn tune. The views draw their own copy, which can change during playback. */
function drawForTiming(music: string): TuneObject {
  const tune = abcjs.renderAbc(document.createElement('div'), music)[0];
  showEveryPass(tune);
  return tune;
}
