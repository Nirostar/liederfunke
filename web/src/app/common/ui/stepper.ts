import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Icon } from './icon';

/** Changes a number in steps. The content shows the current value. */
@Component({
  selector: 'app-stepper',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="group" [attr.aria-label]="label()">
      <span>{{ label() }}</span>
      <button
        type="button"
        class="icon-button"
        [disabled]="value() <= min()"
        [attr.aria-label]="decreaseLabel()"
        (click)="value.set(value() - step())"
      >
        <app-icon name="minus" />
      </button>
      <output><ng-content /></output>
      <button
        type="button"
        class="icon-button"
        [disabled]="value() >= max()"
        [attr.aria-label]="increaseLabel()"
        (click)="value.set(value() + step())"
      >
        <app-icon name="plus" />
      </button>
    </div>
  `,
  styles: `
    div {
      display: grid;
      grid-template-columns: 1fr auto 7rem auto;
      align-items: center;
      min-block-size: 3.5rem;
      border-block-end: 1px solid var(--line);
    }
    output {
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class Stepper {
  readonly label = input.required<string>();
  readonly decreaseLabel = input.required<string>();
  readonly increaseLabel = input.required<string>();
  readonly min = input.required<number>();
  readonly max = input.required<number>();
  readonly step = input(1);
  readonly value = model.required<number>();
}
