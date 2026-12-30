import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label>
      {{ label() }}
      <input type="checkbox" [checked]="on()" (change)="on.set(!on())" />
    </label>
  `,
  styles: `
    label {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-block-size: 3.5rem;
    }
    input {
      flex: none;
      inline-size: 1.5rem;
      block-size: 1.5rem;
      accent-color: var(--ember);
    }
  `,
})
export class Switch {
  readonly label = input.required<string>();
  readonly on = model.required<boolean>();
}
