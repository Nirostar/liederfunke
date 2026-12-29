import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-category-menu',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav [attr.aria-label]="label()">
      <button
        type="button"
        [attr.aria-current]="chosen() === null ? 'true' : null"
        (click)="choose.emit(null)"
      >
        {{ 'menu.allSongs' | transloco }}
      </button>
      @if (categories().length) {
        <h2 id="menu-categories">{{ 'menu.categories' | transloco }}</h2>
        <ul aria-labelledby="menu-categories">
          @for (name of categories(); track name) {
            <li>
              <button
                type="button"
                [attr.aria-current]="chosen() === name ? 'true' : null"
                (click)="choose.emit(name)"
              >
                {{ name }}
              </button>
            </li>
          }
        </ul>
      }
    </nav>
  `,
  styles: `
    h2 {
      margin: 1rem 0.75rem 0.25rem;
      color: var(--muted);
      font-size: 0.875rem;
      font-weight: 600;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    button {
      inline-size: 100%;
      min-block-size: 3rem;
      padding: 0.5rem 0.75rem;
      border: 0;
      border-radius: 0.75rem;
      background: none;
      color: inherit;
      text-align: start;
      overflow-wrap: anywhere;
      cursor: pointer;
    }
    [aria-current] {
      background: var(--ember);
      color: var(--on-ember);
      font-weight: 600;
    }
    button:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: -4px;
    }
  `,
})
export class CategoryMenu {
  readonly label = input.required<string>();
  readonly categories = input.required<readonly string[]>();
  /** The chosen category, or null for all songs. */
  readonly chosen = input.required<string | null>();
  readonly choose = output<string | null>();
}
