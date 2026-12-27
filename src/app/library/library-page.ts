import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SettingsSheet } from '../settings/settings-sheet';
import { SongLibrary } from '../songs/song-library';
import { Icon } from '../ui/icon';
import { LibrarySearch } from './library-search';

@Component({
  selector: 'app-library-page',
  imports: [Icon, RouterLink, SettingsSheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library-page.html',
  styleUrl: './library-page.css',
})
export class LibraryPage {
  protected readonly library = inject(SongLibrary);
  protected readonly query = inject(LibrarySearch).query;
  protected readonly matches = computed(() => this.library.search(this.query()));
}
