import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { SoundingNote } from '../common/music/place';
import type { Song } from '../common/songs/song';
import type { Verse } from './lead-sheet';
import { ExtraVerses } from './ui/extra-verses';
import { Lyrics } from './ui/lyrics';
import { Notation } from './ui/notation';
import { SongHeading } from './ui/song-heading';
import { ViewerSettings } from './viewer-settings';

/** Shows a song in the chosen view and size, and highlights what is being sung. */
@Component({
  selector: 'app-song-viewer',
  imports: [ExtraVerses, Lyrics, Notation, SongHeading, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-song-heading [song]="song()" />
    @if (settings.view() === 'notes') {
      <app-notation
        [music]="song().music"
        [label]="'song.sheetMusic' | transloco: { title: song().title }"
        [transpose]="transpose()"
        [size]="settings.size()"
        [currentVerse]="currentVerse()"
        [currentNote]="currentNote()"
      />
    } @else {
      <app-lyrics
        [verses]="sungParts()"
        [language]="song().language"
        [size]="settings.size()"
        [currentVerse]="currentPart()"
        [currentNote]="currentNote()"
      />
    }
    <app-extra-verses
      [verses]="song().extraVerses"
      [size]="settings.size()"
      [lang]="song().language"
    />
  `,
})
export class SongViewer {
  readonly song = input.required<Song>();
  /** The verses in the order in which they are sung, with the refrain after the last one. */
  readonly sungParts = input.required<readonly Verse[]>();
  readonly transpose = input.required<number>();
  /** Index of the part that is being sung. */
  readonly currentPart = input.required<number>();
  readonly currentNote = input.required<SoundingNote | null>();

  protected readonly settings = inject(ViewerSettings);
  /** The notes show the refrain after the last verse at the words of that verse. */
  protected readonly currentVerse = computed(() =>
    this.sungParts()[this.currentPart()]?.isRefrain ? this.currentPart() - 1 : this.currentPart(),
  );
}
