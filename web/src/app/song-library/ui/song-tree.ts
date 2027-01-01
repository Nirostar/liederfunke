import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Song } from '../../common/songs/song';
import { Icon } from '../../common/ui/icon';
import { VisibilityMark } from '../../common/ui/visibility-mark';

export interface Folder {
  readonly name: string;
  readonly songs: readonly Song[];
}

/** Folders of songs, of which one can be open at a time, followed by the songs outside of them. */
@Component({
  selector: 'app-song-tree',
  imports: [Icon, NgTemplateOutlet, RouterLink, VisibilityMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav [attr.aria-label]="label()">
      @for (folder of folders(); track folder.name) {
        <details
          #details
          [open]="unfolded() === folder.name"
          (toggle)="remember(folder.name, details)"
        >
          <summary><app-icon name="unfold" />{{ folder.name }}</summary>
          <ng-container
            [ngTemplateOutlet]="links"
            [ngTemplateOutletContext]="{ $implicit: folder.songs }"
          />
        </details>
      }
      @if (songs().length) {
        <ng-container
          [ngTemplateOutlet]="links"
          [ngTemplateOutletContext]="{ $implicit: songs() }"
        />
      }
    </nav>
    <ng-template #links let-songs>
      <ul>
        @for (song of songs; track song.id) {
          <li [lang]="song.language">
            <a
              [routerLink]="['/songs', song.id]"
              queryParamsHandling="preserve"
              (click)="chosen.emit()"
              [attr.aria-current]="song.id === openSong() ? 'page' : null"
              >{{ song.title }}<app-visibility-mark [isPublic]="song.isPublic"
            /></a>
          </li>
        }
      </ul>
    </ng-template>
  `,
  styles: `
    :host {
      flex: 1;
      display: block;
      min-block-size: 0;
      overflow-y: auto;
      overscroll-behavior-y: contain;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    details ul {
      margin-inline-start: 1.25rem;
      padding-inline-start: 0.5rem;
      border-inline-start: 1px solid var(--line);
    }
    summary,
    a {
      display: flex;
      align-items: center;
      min-block-size: 2.75rem;
      padding: 0.375rem 0.75rem;
      border-radius: 0.75rem;
      line-height: 1.3;
      cursor: pointer;
    }
    summary {
      gap: 0.25rem;
      padding-inline-start: 0.5rem;
      font-weight: 600;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    details[open] app-icon {
      rotate: 90deg;
    }
    a {
      justify-content: space-between;
      gap: 0.5rem;
      color: inherit;
      text-decoration: none;
    }
    a:not([aria-current]) app-visibility-mark {
      color: var(--muted);
    }
    [aria-current] {
      background: var(--ember);
      color: var(--on-ember);
      font-weight: 600;
    }
    @media (hover: hover) {
      summary:hover,
      a:not([aria-current]):hover {
        background: var(--page);
      }
    }
    :focus-visible {
      outline: 2px solid currentColor;
      outline-offset: -4px;
    }
  `,
})
export class SongTree {
  readonly label = input.required<string>();
  readonly folders = input<readonly Folder[]>([]);
  readonly songs = input.required<readonly Song[]>();
  readonly openSong = input.required<string | null>();
  readonly chosen = output();
  protected readonly unfolded = signal<string | null>(null);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const id = this.openSong();
      const containing = this.folders().filter(({ songs }) => songs.some((song) => song.id === id));
      const isVisible = untracked(() => containing.some(({ name }) => name === this.unfolded()));
      if (!containing.length || isVisible) return;
      this.unfolded.set(containing[0].name);
      requestAnimationFrame(() =>
        host.querySelector('[open] [aria-current]')?.scrollIntoView({ block: 'nearest' }),
      );
    });
  }

  protected remember(folder: string, details: HTMLDetailsElement): void {
    if (!details.open) {
      this.unfolded.update((unfolded) => (unfolded === folder ? null : unfolded));
    } else if (this.unfolded() !== folder) {
      this.unfolded.set(folder);
      // The folder that closes above this one may pull it out of sight.
      requestAnimationFrame(() => details.firstElementChild!.scrollIntoView({ block: 'nearest' }));
    }
  }
}
