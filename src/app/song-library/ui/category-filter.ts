import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  model,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-category-filter',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset>
      <legend class="visually-hidden">{{ 'library.category' | transloco }}</legend>
      <label>
        <input
          type="radio"
          name="category"
          [checked]="chosen() === null"
          (change)="chosen.set(null)"
        />
        {{ 'library.allSongs' | transloco }}
      </label>
      @for (name of categories(); track name) {
        <label>
          <input
            type="radio"
            name="category"
            [checked]="chosen() === name"
            (change)="chosen.set(name)"
          />
          {{ name }}
        </label>
      }
    </fieldset>
  `,
  styles: `
    /* One row that scrolls to the edges of the screen, so that a cut name shows that there is more. */
    fieldset {
      display: flex;
      gap: 0.5rem;
      min-inline-size: 0;
      margin-inline: -1rem;
      padding: 0.75rem 1rem 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    label {
      position: relative;
      flex: none;
      display: grid;
      place-items: center;
      min-block-size: 2.75rem;
      padding-inline: 1rem;
      border: 1px solid var(--line);
      border-radius: 1.375rem;
      background: var(--raised);
      cursor: pointer;
    }
    label:has(:checked) {
      border-color: var(--ember);
      background: var(--ember);
      color: var(--on-ember);
    }
    label:has(:focus-visible) {
      outline: 2px solid currentColor;
      outline-offset: -4px;
    }
    input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  `,
})
export class CategoryFilter {
  readonly categories = input.required<readonly string[]>();
  /** The chosen category, or null for all songs. */
  readonly chosen = model.required<string | null>();

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    afterRenderEffect(() => {
      this.chosen();
      const row = host.querySelector('fieldset')!;
      const chosen = row.querySelector<HTMLElement>('label:has(:checked)');
      if (chosen) row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
    });
  }
}
