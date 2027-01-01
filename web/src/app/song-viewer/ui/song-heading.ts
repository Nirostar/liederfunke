import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { Song } from '../../common/songs/song';
import { VisibilityMark } from '../../common/ui/visibility-mark';

@Component({
  selector: 'app-song-heading',
  imports: [TranslocoPipe, VisibilityMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 [lang]="song().language">{{ song().title }}</h1>
    <p>
      @if (song().composer; as name) {
        <span>{{ 'song.music' | transloco: { name } }}</span>
      }
      @if (song().lyricist; as name) {
        <span>{{ 'song.words' | transloco: { name } }}</span>
      }
    </p>
    <app-visibility-mark [isPublic]="song().isPublic" [showsText]="true" />
  `,
  styles: `
    h1 {
      margin: 0;
      font: 700 1.625rem/1.25 var(--title-font);
      text-wrap: balance;
    }
    p {
      margin: 0.25rem 0 0.5rem;
      color: var(--muted);
      font-size: 0.875rem;
    }
    span {
      display: block;
    }
    app-visibility-mark {
      margin-block-end: 1.25rem;
    }
  `,
})
export class SongHeading {
  readonly song = input.required<Song>();
}
