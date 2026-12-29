import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LibrarySearch } from './library-search';
import { SearchField } from './ui/search-field';
import { SongTree } from './ui/song-tree';

/** All songs in folders, one for each category. A search lists the songs of all folders that it finds. */
@Component({
  selector: 'app-library-menu',
  imports: [RouterLink, RouterLinkActive, SearchField, SongTree, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (withSearch()) {
      <app-search-field [label]="'library.search' | transloco" [(query)]="search.query" />
    }
    <a
      routerLink="/"
      queryParamsHandling="preserve"
      routerLinkActive
      [routerLinkActiveOptions]="samePage"
      ariaCurrentWhenActive="page"
      (click)="left.emit()"
      >{{ 'home.title' | transloco }}</a
    >
    <a
      routerLink="/songs"
      queryParamsHandling="preserve"
      routerLinkActive
      [routerLinkActiveOptions]="samePage"
      ariaCurrentWhenActive="page"
      (click)="showAll()"
      >{{ 'menu.allSongs' | transloco }}</a
    >
    @if (withSearch() && search.query()) {
      <app-song-tree
        [label]="'library.title' | transloco"
        [songs]="search.matchesInAllCategories()"
        [openSong]="openSong()"
      />
      @if (!search.matchesInAllCategories().length) {
        <p role="status">{{ 'library.noMatch' | transloco: { query: search.query() } }}</p>
      }
    } @else {
      <app-song-tree
        [label]="'library.title' | transloco"
        [folders]="search.folders()"
        [songs]="search.songsWithoutCategory()"
        [openSong]="openSong()"
      />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-block-size: 0;
    }
    app-search-field {
      margin-block-end: 0.5rem;
    }
    a {
      flex: none;
      display: flex;
      align-items: center;
      min-block-size: 2.75rem;
      padding-inline: 0.75rem;
      border-radius: 0.75rem;
      color: inherit;
      font-weight: 600;
      text-decoration: none;
    }
    [aria-current] {
      background: var(--ember);
      color: var(--on-ember);
    }
    a:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: -4px;
    }
    p {
      margin: 0.75rem;
      color: var(--muted);
    }
  `,
})
export class LibraryMenu {
  protected readonly search = inject(LibrarySearch);
  protected readonly samePage: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };
  readonly withSearch = input(false);
  /** The id of the open song, if there is one. */
  readonly openSong = input.required<string | null>();
  /** Another page was chosen that is not a song. */
  readonly left = output();

  protected showAll(): void {
    this.search.category.set(null);
    this.search.query.set('');
    window.scrollTo({ top: 0 });
    this.left.emit();
  }
}
