import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Icon } from '../../common/ui/icon';

@Component({
  selector: 'app-search-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <search>
      <app-icon name="search" />
      <input
        #field
        type="search"
        autocomplete="off"
        enterkeyhint="search"
        [value]="query()"
        [placeholder]="label()"
        [attr.aria-label]="label()"
        (input)="query.set(field.value)"
        (keydown.enter)="field.blur()"
      />
    </search>
  `,
  styles: `
    search {
      position: relative;
      display: block;
    }
    app-icon {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0.75rem;
      align-items: center;
      color: var(--muted);
      pointer-events: none;
    }
    input {
      inline-size: 100%;
      min-block-size: 3rem;
      padding-inline: 2.75rem 0.75rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      background: var(--raised);
      color: inherit;
      font: inherit;
    }
  `,
})
export class SearchField {
  readonly label = input.required<string>();
  readonly query = model.required<string>();
}
