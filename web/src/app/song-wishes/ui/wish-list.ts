import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../../common/ui/icon';
import type { Wish } from '../song-wishes';

@Component({
  selector: 'app-wish-list',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (wish of wishes(); track wish.id) {
        <li>
          <div>
            <span class="wish">{{ wish.text }}</span>
            <span class="note">
              @if (wish.isWaiting) {
                {{ 'wishes.notSent' | transloco }}
              } @else if (wish.addedBy) {
                {{ 'wishes.addedBy' | transloco: { name: wish.addedBy } }}
              }
            </span>
          </div>
          @if (wish.isRemovable) {
            <button
              type="button"
              class="icon-button"
              [attr.aria-label]="'wishes.remove' | transloco: { wish: wish.text }"
              (click)="removed.emit(wish.id)"
            >
              <app-icon name="close" />
            </button>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      min-block-size: 3.5rem;
      padding-block: 0.25rem;
    }
    li + li {
      border-block-start: 1px solid var(--line);
    }
    div {
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }
    .wish {
      display: block;
      font-weight: 600;
    }
    .note {
      display: block;
      color: var(--muted);
      font-size: 0.875rem;
    }
    button {
      flex: none;
      color: var(--muted);
    }
  `,
})
export class WishList {
  readonly wishes = input.required<readonly Wish[]>();
  /** The id of the wish. */
  readonly removed = output<string>();
}
