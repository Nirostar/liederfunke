import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Folder } from './song-tree';

/** Links to the list, one for all songs and one for each category. */
@Component({
  selector: 'app-category-tiles',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      <li>
        <a
          routerLink="/songs"
          queryParamsHandling="preserve"
          class="all"
          (click)="choose.emit(null)"
        >
          <span>{{ allLabel() }}</span>
          <span class="count">{{ total() }}</span>
        </a>
      </li>
      @for (folder of folders(); track folder.name) {
        <li>
          <a routerLink="/songs" queryParamsHandling="preserve" (click)="choose.emit(folder.name)">
            <span>{{ folder.name }}</span>
            <span class="count">{{ folder.songs.length }}</span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(9rem, 100%), 1fr));
      gap: 0.75rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 0.75rem;
      block-size: 100%;
      min-block-size: 5.5rem;
      padding: 0.875rem;
      border: 1px solid var(--line);
      border-radius: 1rem;
      background: var(--raised);
      color: inherit;
      font-weight: 600;
      line-height: 1.3;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .all {
      border-color: var(--ember);
      background: var(--ember);
      color: var(--on-ember);
    }
    .count {
      font: 700 1.5rem/1 var(--title-font);
      font-variant-numeric: tabular-nums;
    }
    a:not(.all) .count {
      color: var(--ember);
    }
    @media (hover: hover) {
      a:hover {
        border-color: currentColor;
      }
    }
  `,
})
export class CategoryTiles {
  readonly allLabel = input.required<string>();
  readonly total = input.required<number>();
  readonly folders = input.required<readonly Folder[]>();
  /** The chosen category, or null for all songs. */
  readonly choose = output<string | null>();
}
