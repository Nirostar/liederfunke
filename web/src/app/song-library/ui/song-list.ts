import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Song } from '../../common/songs/song';
import { VisibilityMark } from '../../common/ui/visibility-mark';

/** Links to songs. The content explains why there are none. */
@Component({
  selector: 'app-song-list',
  imports: [RouterLink, VisibilityMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (song of songs(); track song.id) {
        <li [lang]="song.language">
          <a [routerLink]="['/songs', song.id]" queryParamsHandling="preserve">
            <div>
              <span class="song-title">{{ song.title }}</span>
              <span class="first-line">{{ song.firstLine }}</span>
            </div>
            <app-visibility-mark [isPublic]="song.isPublic" />
          </a>
        </li>
      } @empty {
        <li class="empty" role="status"><ng-content /></li>
      }
    </ul>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li + li {
      border-block-start: 1px solid var(--line);
    }
    a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding-block: 0.875rem;
      color: inherit;
      text-decoration: none;
    }
    .song-title {
      display: block;
      font: 600 1.1875rem/1.35 var(--title-font);
    }
    .first-line {
      display: block;
      color: var(--muted);
    }
    app-visibility-mark {
      color: var(--muted);
    }
    .empty {
      padding-block: 2rem;
      color: var(--muted);
    }
  `,
})
export class SongList {
  readonly songs = input.required<readonly Song[]>();
}
