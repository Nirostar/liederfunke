import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../common/ui/icon';
import { Sheet } from '../common/ui/sheet';
import { SongWishes } from './song-wishes';
import { WishList } from './ui/wish-list';

/** The songs that people miss, and a field for another one. */
@Component({
  selector: 'app-wish-sheet',
  imports: [Icon, Sheet, TranslocoPipe, WishList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'wishes.title' | transloco">
      <form (submit)="$event.preventDefault(); add(field.value)">
        <input
          #field
          autocomplete="off"
          enterkeyhint="done"
          maxlength="200"
          [value]="text()"
          [placeholder]="'wishes.field' | transloco"
          [attr.aria-label]="'wishes.field' | transloco"
          (input)="text.set(field.value)"
        />
        <button type="submit" class="primary-button" [attr.aria-label]="'wishes.add' | transloco">
          <app-icon name="plus" />
        </button>
      </form>
      <p role="alert">
        @if (wishes.problem(); as problem) {
          {{ 'accounts.problems.' + problem | transloco }}
        }
      </p>
      <app-wish-list [wishes]="wishes.wishes()" (removed)="wishes.remove($event)" />
    </app-sheet>
  `,
  styles: `
    form {
      display: flex;
      gap: 0.5rem;
      margin-block-start: 0.5rem;
    }
    input {
      flex: 1;
      min-inline-size: 0;
      min-block-size: 3rem;
      padding-inline: 0.75rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      background: var(--page);
      color: inherit;
    }
    .primary-button {
      flex: none;
      padding-inline: 0.75rem;
    }
    p {
      margin: 0.5rem 0;
      color: var(--ember);
    }
    p:empty {
      margin: 0;
    }
    app-wish-list {
      display: block;
      margin-block-start: 0.5rem;
    }
  `,
})
export class WishSheet {
  protected readonly wishes = inject(SongWishes);
  protected readonly text = signal('');
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly sheet = viewChild.required(Sheet);

  /** Starts with the words of a search that found nothing. */
  open(missingSong = ''): void {
    this.text.set(missingSong);
    void this.wishes.load();
    this.sheet().open();
    this.field().nativeElement.focus();
  }

  protected add(text: string): void {
    void this.wishes.add(text);
    this.text.set('');
  }
}
