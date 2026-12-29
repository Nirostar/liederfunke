import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from '../../sessions/session';
import { SessionSheet } from '../../sessions/session-sheet';
import { SettingsSheet } from './settings-sheet';
import { SongLibrary } from '../../common/songs/song-collection';
import { Icon } from '../../common/ui/icon';
import { LibrarySearch } from '../../song-library/library-search';

@Component({
  selector: 'app-library-page',
  imports: [Icon, RouterLink, SessionSheet, SettingsSheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library-page.html',
  styleUrl: './library-page.css',
})
export class LibraryPage {
  protected readonly library = inject(SongLibrary);
  protected readonly session = inject(Session);
  private readonly choice = inject(LibrarySearch);
  protected readonly query = this.choice.query;
  protected readonly category = this.choice.category;
  protected readonly matches = computed(() => this.library.search(this.query(), this.category()));

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    afterNextRender(() => {
      const row = host.querySelector<HTMLElement>('.categories');
      const chosen = row?.querySelector<HTMLElement>('label:has(:checked)');
      if (row && chosen)
        row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
    });
  }
}
